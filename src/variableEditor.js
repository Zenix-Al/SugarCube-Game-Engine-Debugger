/**
 * Variable Editor - Search and edit SugarCube variables (including deep paths).
 */

const CACHE_TTL_MS = 1000;
const MAX_VALUE_CHARS = 1800;
const MAX_SEARCH_CHARS = 4000;
const MAX_DEPTH = 14;
const MAX_INDEX_SIZE = 12000;

export class VariableEditor {
  constructor() {
    this.selectedVar = null;
    this.searchCache = null;
    this.cacheTimestamp = 0;
    this._buildToken = 0;
  }

  /**
   * Build searchable index of variables and nested values.
   */
  buildSearchIndex() {
    if (this.isCacheFresh()) {
      return this.searchCache;
    }

    const root = this.getStoryVariablesRoot();
    const state = this.createTraversalState(root);

    while (state.cursor < state.queue.length && state.index.length < MAX_INDEX_SIZE) {
      this.consumeQueueItem(state);
    }

    this.commitCache(state.index);
    return state.index;
  }

  /**
   * Build index incrementally to avoid UI freezes.
   */
  async buildSearchIndexAsync({ frameBudgetMs = 8, onProgress } = {}) {
    if (this.isCacheFresh()) {
      return this.searchCache;
    }

    const root = this.getStoryVariablesRoot();
    const state = this.createTraversalState(root);

    while (state.cursor < state.queue.length && state.index.length < MAX_INDEX_SIZE) {
      const frameStart = this.now();
      while (
        state.cursor < state.queue.length &&
        state.index.length < MAX_INDEX_SIZE &&
        this.now() - frameStart < frameBudgetMs
      ) {
        this.consumeQueueItem(state);
      }

      if (typeof onProgress === "function") {
        onProgress({
          processed: state.processed,
          indexed: state.index.length,
          queued: state.queue.length - state.cursor,
        });
      }

      await this._yieldToBrowser();
    }

    this.commitCache(state.index);
    return state.index;
  }

  search(query) {
    const index = this.buildSearchIndex();
    const q = String(query || "")
      .toLowerCase()
      .trim();

    if (!q) {
      return index;
    }

    return index.filter((item) => item.searchText.includes(q));
  }

  async searchAsync(query, { frameBudgetMs = 8, onProgress } = {}) {
    const index = await this.buildSearchIndexAsync({ frameBudgetMs, onProgress });
    const q = String(query || "")
      .toLowerCase()
      .trim();

    if (!q) {
      return index;
    }

    return index.filter((item) => item.searchText.includes(q));
  }

  /**
   * Get variable value by path (supports array/object paths).
   */
  getVariable(path) {
    const tokens = this.parsePath(path);
    let current = this.getStoryVariablesRoot();

    for (const token of tokens) {
      if (current == null) {
        return undefined;
      }
      current = current[token];
    }

    return current;
  }

  /**
   * Parse text input into typed value.
   */
  parseValue(input) {
    if (typeof input !== "string") {
      return input;
    }

    const trimmed = input.trim();

    if (trimmed === "") return "";
    if (trimmed === "undefined") return undefined;
    if (trimmed === "null") return null;
    if (trimmed === "true") return true;
    if (trimmed === "false") return false;

    if (/^-?(?:\d+|\d+\.\d+|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
      return Number(trimmed);
    }

    if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
      return trimmed.slice(1, -1);
    }

    if (
      trimmed.startsWith("{") ||
      trimmed.startsWith("[") ||
      trimmed.startsWith('"') ||
      trimmed.startsWith("'")
    ) {
      try {
        return JSON.parse(trimmed);
      } catch {
        // Fall through to plain string
      }
    }

    return input;
  }

  /**
   * Set variable value by path. Creates missing containers when needed.
   */
  setValue(path, value) {
    const tokens = this.parsePath(path);
    if (!tokens.length) {
      throw new Error("Invalid variable path.");
    }

    let current = this.getStoryVariablesRoot();

    for (let i = 0; i < tokens.length - 1; i++) {
      const token = tokens[i];
      const nextToken = tokens[i + 1];

      if (!this.isObjectLike(current)) {
        throw new Error(`Cannot navigate into non-object segment "${String(token)}".`);
      }

      if (!this.isObjectLike(current[token])) {
        current[token] = typeof nextToken === "number" ? [] : {};
      }

      current = current[token];
    }

    const lastToken = tokens[tokens.length - 1];
    if (!this.isObjectLike(current)) {
      throw new Error("Cannot assign into non-object target.");
    }

    current[lastToken] = value;
    this.invalidateCache();
    return true;
  }

  /**
   * Format value for display with circular-reference safety.
   */
  formatValue(value, { maxChars = 8000 } = {}) {
    if (typeof value === "string") {
      return value;
    }
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
      return String(value);
    }
    if (value === null) return "null";
    if (typeof value === "undefined") return "undefined";
    if (typeof value === "function") return "[Function]";

    const serialized = this.safeStringify(value, 2);
    if (serialized.length > maxChars) {
      return `${serialized.slice(0, maxChars)}...`;
    }

    return serialized;
  }

  invalidateCache() {
    this.searchCache = null;
    this.cacheTimestamp = 0;
    this._buildToken++;
  }

  isCacheFresh() {
    if (!Array.isArray(this.searchCache)) return false;
    return Date.now() - this.cacheTimestamp < CACHE_TTL_MS;
  }

  getStoryVariablesRoot() {
    return SugarCube?.State?.variables || {};
  }

  createTraversalState(root) {
    const queue = [];
    const index = [];
    const visited = new WeakSet();

    const rootKeys = Object.keys(root);
    for (const key of rootKeys) {
      if (this.shouldSkipKey(key)) continue;
      const value = root[key];
      const path = this.composePath("", key, false);
      const item = this.buildIndexItem(path, value, key);
      index.push(item);
      queue.push({ value, path, depth: 0 });
    }

    return {
      queue,
      cursor: 0,
      index,
      visited,
      processed: 0,
    };
  }

  consumeQueueItem(state) {
    const node = state.queue[state.cursor++];
    state.processed += 1;

    if (!this.isTraversable(node?.value)) {
      return;
    }

    if (state.visited.has(node.value)) {
      return;
    }
    state.visited.add(node.value);

    if (node.depth >= MAX_DEPTH) {
      return;
    }

    if (Array.isArray(node.value)) {
      for (let i = 0; i < node.value.length && state.index.length < MAX_INDEX_SIZE; i++) {
        const value = node.value[i];
        const path = this.composePath(node.path, String(i), true);
        const item = this.buildIndexItem(path, value, String(i));
        state.index.push(item);
        if (this.isTraversable(value)) {
          state.queue.push({ value, path, depth: node.depth + 1 });
        }
      }
      return;
    }

    for (const key of Object.keys(node.value)) {
      if (state.index.length >= MAX_INDEX_SIZE) break;
      if (this.shouldSkipKey(key)) continue;

      const value = node.value[key];
      const path = this.composePath(node.path, key, false);
      const item = this.buildIndexItem(path, value, key);
      state.index.push(item);

      if (this.isTraversable(value)) {
        state.queue.push({ value, path, depth: node.depth + 1 });
      }
    }
  }

  buildIndexItem(path, value, key) {
    const displayPath = `$${path}`;
    const valueStr = this.previewValue(value);
    const type = this.getValueType(value);
    const searchText = `${displayPath} ${key} ${type} ${valueStr}`.toLowerCase().slice(
      0,
      MAX_SEARCH_CHARS,
    );

    return {
      path,
      displayPath,
      value,
      valueStr,
      key,
      type,
      searchText,
    };
  }

  previewValue(value) {
    if (typeof value === "string") {
      return value.length > MAX_VALUE_CHARS ? `${value.slice(0, MAX_VALUE_CHARS)}...` : value;
    }
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
      return String(value);
    }
    if (value === null) return "null";
    if (typeof value === "undefined") return "undefined";
    if (typeof value === "function") return "[Function]";
    if (Array.isArray(value)) return `[Array(${value.length})]`;

    if (this.isObjectLike(value)) {
      const keys = Object.keys(value);
      const preview = keys.slice(0, 6).join(", ");
      return `[Object(${keys.length})${preview ? `: ${preview}` : ""}${keys.length > 6 ? ", ..." : ""}]`;
    }

    return String(value);
  }

  getValueType(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    return typeof value;
  }

  composePath(parentPath, key, isArrayIndex) {
    if (isArrayIndex) {
      return parentPath ? `${parentPath}[${key}]` : `[${key}]`;
    }

    const isIdentifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key);

    if (!parentPath) {
      return isIdentifier ? key : `[${JSON.stringify(key)}]`;
    }

    return isIdentifier ? `${parentPath}.${key}` : `${parentPath}[${JSON.stringify(key)}]`;
  }

  parsePath(path) {
    const source = String(path || "").trim().replace(/^\$/, "");
    if (!source) return [];

    const tokens = [];
    let i = 0;

    while (i < source.length) {
      const char = source[i];

      if (char === ".") {
        i += 1;
        continue;
      }

      if (char === "[") {
        i += 1;
        while (i < source.length && /\s/.test(source[i])) i += 1;

        if (i >= source.length) break;

        if (source[i] === "'" || source[i] === '"') {
          const quote = source[i];
          i += 1;
          let token = "";

          while (i < source.length) {
            const current = source[i];
            if (current === "\\" && i + 1 < source.length) {
              token += source[i + 1];
              i += 2;
              continue;
            }
            if (current === quote) {
              i += 1;
              break;
            }
            token += current;
            i += 1;
          }

          while (i < source.length && /\s/.test(source[i])) i += 1;
          if (source[i] === "]") i += 1;
          tokens.push(token);
          continue;
        }

        let raw = "";
        while (i < source.length && source[i] !== "]") {
          raw += source[i];
          i += 1;
        }
        if (source[i] === "]") i += 1;

        const trimmed = raw.trim();
        if (trimmed === "") continue;

        if (/^\d+$/.test(trimmed)) {
          tokens.push(Number(trimmed));
        } else {
          tokens.push(trimmed);
        }
        continue;
      }

      let identifier = "";
      while (i < source.length && source[i] !== "." && source[i] !== "[") {
        identifier += source[i];
        i += 1;
      }

      const token = identifier.trim();
      if (token) tokens.push(token);
    }

    return tokens;
  }

  shouldSkipKey(key) {
    if (typeof key !== "string") return true;
    if (key === "widget") return true;
    if (key.toLowerCase().includes("widget")) return true;
    if (key.startsWith("__scdbg_")) return true;
    return false;
  }

  isObjectLike(value) {
    return value !== null && (typeof value === "object" || typeof value === "function");
  }

  isTraversable(value) {
    return value !== null && typeof value === "object";
  }

  safeStringify(value, spacing = 0) {
    const seen = new WeakSet();

    try {
      return JSON.stringify(
        value,
        (key, current) => {
          if (typeof current === "function") return "[Function]";
          if (typeof current === "bigint") return `${String(current)}n`;
          if (typeof current === "symbol") return String(current);

          if (typeof current === "object" && current !== null) {
            if (seen.has(current)) return "[Circular]";
            seen.add(current);
          }

          return current;
        },
        spacing,
      );
    } catch (error) {
      return `[Unserializable: ${error.message}]`;
    }
  }

  now() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  _yieldToBrowser() {
    return new Promise((resolve) => {
      if (typeof requestIdleCallback === "function") {
        requestIdleCallback(() => resolve(), { timeout: 50 });
        return;
      }

      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => resolve());
        return;
      }

      setTimeout(resolve, 0);
    });
  }

  commitCache(index) {
    this.searchCache = index;
    this.cacheTimestamp = Date.now();
  }
}

export default new VariableEditor();
