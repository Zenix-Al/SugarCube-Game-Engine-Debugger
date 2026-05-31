/**
 * Analyzes the current passage for conditions, variables, and links.
 */

import { debugError } from "./logger.js";

class PassageAnalyzer {
  static analyzeConditions(sourceText) {
    const conditionRegex = /<<(if|elseif|else|\/if)[\s\S]*?>>/gi;
    const matches = sourceText.match(conditionRegex) || [];

    return {
      found: matches.length > 0,
      conditions: matches.map((match) => ({
        raw: match,
        type: this.getConditionType(match),
      })),
    };
  }

  static analyzeConditionBlocks(sourceText) {
    const source = String(sourceText || "");
    const tokenRegex = /<<\s*(if|elseif|else|\/if)\b([\s\S]*?)>>/gi;
    const stack = [];
    const blocks = [];
    let match;

    while ((match = tokenRegex.exec(source)) !== null) {
      const tokenType = String(match[1] || "").toLowerCase();
      const tokenArgs = String(match[2] || "").trim();
      const tokenRaw = String(match[0] || "");
      const tokenStart = match.index;
      const tokenEnd = tokenRegex.lastIndex;

      if (tokenType === "if") {
        const block = {
          depth: stack.length,
          start: tokenStart,
          end: null,
          branches: [],
          openingToken: tokenRaw,
        };

        const branch = {
          type: "if",
          condition: tokenArgs,
          tokenRaw,
          contentStart: tokenEnd,
          contentEnd: source.length,
          summary: null,
        };

        block.branches.push(branch);
        block.currentBranch = branch;
        stack.push(block);
        continue;
      }

      const current = stack[stack.length - 1];
      if (!current) continue;

      if (tokenType === "elseif" || tokenType === "else") {
        if (current.currentBranch) {
          current.currentBranch.contentEnd = tokenStart;
        }

        const branch = {
          type: tokenType,
          condition: tokenArgs,
          tokenRaw,
          contentStart: tokenEnd,
          contentEnd: source.length,
          summary: null,
        };

        current.branches.push(branch);
        current.currentBranch = branch;
        continue;
      }

      if (tokenType === "/if") {
        if (current.currentBranch) {
          current.currentBranch.contentEnd = tokenStart;
        }
        current.end = tokenEnd;
        stack.pop();
        blocks.push(current);
      }
    }

    while (stack.length > 0) {
      const dangling = stack.pop();
      dangling.end = source.length;
      if (dangling.currentBranch) {
        dangling.currentBranch.contentEnd = source.length;
      }
      blocks.push(dangling);
    }

    const enriched = blocks
      .sort((a, b) => a.start - b.start)
      .map((block, idx) => ({
        id: idx + 1,
        depth: block.depth,
        start: block.start,
        end: block.end,
        openingToken: block.openingToken,
        branches: block.branches.map((branch) => {
          const body = source.slice(branch.contentStart, branch.contentEnd);
          return {
            type: branch.type,
            condition: branch.condition,
            tokenRaw: branch.tokenRaw,
            summary: this.summarizeBranchBody(body),
          };
        }),
      }));

    return {
      found: enriched.length > 0,
      blocks: enriched,
    };
  }

  static getConditionType(text) {
    if (text.startsWith("<<if")) return "if";
    if (text.startsWith("<<elseif")) return "elseif";
    if (text.startsWith("<<else")) return "else";
    if (text.startsWith("<</if")) return "endif";
    return "unknown";
  }

  static getPassageVariables() {
    const vars = SugarCube?.State?.variables || {};
    const cleaned = {};

    for (const key in vars) {
      if (!Object.prototype.hasOwnProperty.call(vars, key)) continue;
      if (
        typeof vars[key] === "function" ||
        key === "widget" ||
        key.toLowerCase().includes("widget")
      ) {
        continue;
      }
      cleaned[key] = vars[key];
    }

    return cleaned;
  }

  static getTemporaryVariables() {
    return { ...(SugarCube?.State?.temporary || {}) };
  }

  static getReferencedVariableNamesFromSource(sourceText) {
    const story = new Set();
    const temp = new Set();

    const storyVarRegex = /\$([a-zA-Z0-9_]+)/g;
    const tempVarRegex = /_([a-zA-Z0-9_]+)/g;

    let match;
    while ((match = storyVarRegex.exec(sourceText)) !== null) {
      const name = match[1];
      if (!name || name === "widget") continue;
      story.add(name);
    }

    while ((match = tempVarRegex.exec(sourceText)) !== null) {
      const name = match[1];
      if (!name) continue;
      temp.add(name);
    }

    return {
      story: Array.from(story).sort(),
      temp: Array.from(temp).sort(),
    };
  }

  static getReferencedVariables() {
    const source = this.getCurrentPassageSource();
    const names = this.getReferencedVariableNamesFromSource(source);

    const storyValues = {};
    const tempValues = {};

    for (const name of names.story) {
      storyValues[name] = SugarCube?.State?.variables?.[name];
    }

    for (const name of names.temp) {
      tempValues[name] = SugarCube?.State?.temporary?.[name];
    }

    return { storyValues, tempValues, names };
  }

  static getPassageMetadata() {
    const title = this.getCurrentPassageTitle();
    const passage = SugarCube?.Story?.get?.(title) || null;
    const tags = Array.isArray(passage?.tags) ? passage.tags : [];
    const state = SugarCube?.State || {};

    return {
      title,
      tags,
      turns: Number.isFinite(state.turns) ? state.turns : null,
      historyLength: Number.isFinite(state.length) ? state.length : null,
      historySize: Number.isFinite(state.size) ? state.size : null,
      sourceChars: String(passage?.text || "").length,
    };
  }

  static analyzeMacroUsage(sourceText) {
    const usage = new Map();
    const macroRegex = /<<\s*(\/?[A-Za-z][\w-]*)\b/g;
    let match;

    while ((match = macroRegex.exec(String(sourceText || ""))) !== null) {
      const rawName = String(match[1] || "").trim();
      if (!rawName) continue;
      const isClosing = rawName.startsWith("/");
      const name = isClosing ? rawName.slice(1) : rawName;
      if (!name) continue;

      if (!usage.has(name)) {
        usage.set(name, {
          name,
          count: 0,
          openingCount: 0,
          closingCount: 0,
        });
      }

      const entry = usage.get(name);
      entry.count += 1;
      if (isClosing) {
        entry.closingCount += 1;
      } else {
        entry.openingCount += 1;
      }
    }

    return Array.from(usage.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }

  static getMacroDetails(sourceText, macroName, { maxSnippets = 6, snippetRadius = 170 } = {}) {
    const source = String(sourceText || "");
    const targetName = String(macroName || "").trim();
    if (!targetName) {
      return {
        name: "",
        total: 0,
        opening: 0,
        closing: 0,
        variables: { story: [], temp: [] },
        snippets: [],
      };
    }

    const regex = new RegExp(`<<\\s*(\\/?)${this.escapeRegex(targetName)}\\b[\\s\\S]*?>>`, "gi");
    const snippets = [];
    let total = 0;
    let opening = 0;
    let closing = 0;
    let match;

    while ((match = regex.exec(source)) !== null) {
      total += 1;
      if (match[1] === "/") {
        closing += 1;
      } else {
        opening += 1;
      }

      if (snippets.length < maxSnippets) {
        const at = match.index;
        const from = Math.max(0, at - snippetRadius);
        const to = Math.min(source.length, regex.lastIndex + snippetRadius);
        const rawSnippet = source.slice(from, to).replace(/\s+/g, " ").trim();
        snippets.push({
          index: at,
          text: rawSnippet,
        });
      }
    }

    const variableRefs = this.extractVariableRefs(source);

    return {
      name: targetName,
      total,
      opening,
      closing,
      variables: variableRefs,
      snippets,
    };
  }

  static summarizeBranchBody(contentText) {
    const content = String(contentText || "");
    const normalized = content.replace(/\s+/g, " ").trim();
    const plainText = content
      .replace(/<<[\s\S]*?>>/g, " ")
      .replace(/\[\[[\s\S]*?\]\]/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z]+;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    const words = plainText ? plainText.split(/\s+/).length : 0;
    const macroMatches = content.match(/<<\s*\/?[A-Za-z][\w-]*\b/g) || [];
    const linkMatches = content.match(/\[\[[^[\]]+?\]\]/g) || [];
    const macroLinkMatches = content.match(/<<\s*(link|button|linkgoto|goto)\b/gi) || [];
    const vars = this.extractVariableRefs(content);
    const preview = normalized
      ? normalized.length > 220
        ? `${normalized.slice(0, 220).trimEnd()}...`
        : normalized
      : "(No body content.)";

    return {
      rawChars: content.length,
      textChars: plainText.length,
      words,
      macroCount: macroMatches.length,
      linkCount: linkMatches.length + macroLinkMatches.length,
      storyVars: vars.story,
      tempVars: vars.temp,
      preview,
    };
  }

  static extractVariableRefs(text) {
    const source = String(text || "");
    const story = new Set();
    const temp = new Set();

    const storyVarRegex = /\$([a-zA-Z0-9_]+)/g;
    const tempVarRegex = /_([a-zA-Z0-9_]+)/g;
    let match;

    while ((match = storyVarRegex.exec(source)) !== null) {
      if (match[1]) story.add(match[1]);
    }

    while ((match = tempVarRegex.exec(source)) !== null) {
      if (match[1]) temp.add(match[1]);
    }

    return {
      story: Array.from(story).sort(),
      temp: Array.from(temp).sort(),
    };
  }

  static escapeRegex(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  static analyzeLinksFromDom() {
    const links = [];
    const root = document.getElementById("passages") || document;
    const elements = root.querySelectorAll("a, button, .link-internal");

    elements.forEach((el) => {
      const domId = this.ensureDomLinkId(el);
      const destination = this.resolveElementDestination(el);
      const text = this.resolveElementText(el);
      const mergeKey = this.getLinkMergeKey(text, destination);

      links.push({
        text,
        destination,
        isMacro: this.isMacroElement(el),
        id: el.getAttribute("id") || null,
        origin: "dom",
        isVisible: true,
        domId,
        actionType: "dom-click",
        mergeKey,
      });
    });

    return links;
  }

  static analyzeLinksFromSource(sourceText) {
    const links = [];

    const pushSourceLink = (text, destination, { isMacro = false, actionType = "navigate" } = {}) => {
      const safeText = String(text || "").trim() || "(Untitled Link)";
      const safeDestination = String(destination || "").trim() || "Executes Code/Macro";

      links.push({
        text: safeText,
        destination: safeDestination,
        isMacro,
        id: null,
        origin: "source",
        isVisible: false,
        actionType,
        mergeKey: this.getLinkMergeKey(safeText, safeDestination),
      });
    };

    // [[text->Passage]], [[Passage<-text]], [[text|Passage]], [[Passage]]
    const bracketLinkRegex = /\[\[([^[\]]+?)\]\]/g;
    let match;

    while ((match = bracketLinkRegex.exec(sourceText)) !== null) {
      const body = (match[1] || "").trim();
      if (!body) continue;

      let text = body;
      let destination = body;

      if (body.includes("->")) {
        const [left, right] = body.split("->");
        text = (left || "").trim();
        destination = (right || "").trim();
      } else if (body.includes("<-")) {
        const [left, right] = body.split("<-");
        destination = (left || "").trim();
        text = (right || "").trim();
      } else if (body.includes("|")) {
        const [left, right] = body.split("|");
        text = (left || "").trim();
        destination = (right || "").trim();
      }

      pushSourceLink(text || destination, destination, { isMacro: false, actionType: "navigate" });
    }

    // <<linkgoto "Text" "Passage">>, <<goto "Passage">>
    const linkGotoRegex = /<<\s*linkgoto\s+"([^"]+)"\s+"([^"]+)"\s*>>/gi;
    while ((match = linkGotoRegex.exec(sourceText)) !== null) {
      pushSourceLink((match[1] || "").trim() || "(linkgoto)", (match[2] || "").trim(), {
        isMacro: true,
        actionType: "navigate",
      });
    }

    const gotoRegex = /<<\s*goto\s+"([^"]+)"\s*>>/gi;
    while ((match = gotoRegex.exec(sourceText)) !== null) {
      const destination = (match[1] || "").trim();
      if (!destination) continue;
      pushSourceLink(destination, destination, { isMacro: true, actionType: "navigate" });
    }

    // <<link ...>>, <<button ...>> opening tags (supports expression args, quoted args, link markup token)
    const linkButtonMacroRegex = /<<\s*(link|button)\s+([\s\S]*?)>>/gi;
    while ((match = linkButtonMacroRegex.exec(sourceText)) !== null) {
      const rawArgs = String(match[2] || "").trim();
      const tokens = this.tokenizeMacroArgs(rawArgs);
      if (!tokens.length) continue;

      const textToken = this.normalizeMacroToken(tokens[0]);
      const destinationToken = tokens.length > 1 ? this.normalizeMacroToken(tokens[1]) : "";
      const destination = destinationToken || "Executes Code/Macro";

      const actionType = this.isLikelyPassageTarget(destinationToken) ? "navigate" : "macro";
      pushSourceLink(textToken || destination || "(Untitled Link)", destination, {
        isMacro: true,
        actionType,
      });
    }

    return links;
  }

  static analyzeAllLinks() {
    const sourceText = this.getCurrentPassageSource();
    const fromSource = this.analyzeLinksFromSource(sourceText);
    const fromDom = this.analyzeLinksFromDom();

    const merged = new Map();

    for (const link of fromSource) {
      merged.set(link.mergeKey, link);
    }

    for (const link of fromDom) {
      const key = link.mergeKey;

      if (merged.has(key)) {
        const existing = merged.get(key);
        merged.set(key, {
          ...existing,
          ...link,
          isVisible: true,
          origin: "dom",
          actionType: "dom-click",
        });
      } else {
        const uniqueDomKey = `${key}::dom:${link.domId}`;
        merged.set(uniqueDomKey, link);
      }
    }

    return Array.from(merged.values());
  }

  static analyzeLinks() {
    return this.analyzeLinksFromDom();
  }

  static getCurrentPassageTitle() {
    try {
      const activeTitle = SugarCube?.State?.active?.title;
      if (typeof activeTitle === "string" && activeTitle.trim()) {
        return activeTitle;
      }
    } catch {
      // ignore
    }

    const fromDom = document.querySelector("#passages .passage")?.getAttribute?.("data-passage");
    if (typeof fromDom === "string" && fromDom.trim()) {
      return fromDom;
    }

    return "Story Loading...";
  }

  static getCurrentPassageSource() {
    try {
      const title = this.getCurrentPassageTitle();
      return SugarCube?.Story?.get?.(title)?.text || "";
    } catch (error) {
      debugError("Could not get passage source:", error);
      return "";
    }
  }

  static resolveElementDestination(el) {
    const dataPassage = (el.getAttribute("data-passage") || "").trim();
    if (dataPassage) return dataPassage;

    const dataSetter = (el.getAttribute("data-setter") || "").trim();
    if (dataSetter) return dataSetter;

    if (el.tagName === "A") {
      const href = (el.getAttribute("href") || "").trim();
      if (href && href !== "#") return href;
    }

    return "Executes Code/Macro";
  }

  static resolveElementText(el) {
    const fromText = (el.textContent || "").trim();
    if (fromText) return fromText;

    const aria = (el.getAttribute("aria-label") || "").trim();
    if (aria) return aria;

    const title = (el.getAttribute("title") || "").trim();
    if (title) return title;

    const html = String(el.innerHTML || "").replace(/\s+/g, " ").trim();
    if (html) {
      const cut = html.length > 120 ? `${html.slice(0, 120)}...` : html;
      return `[Markup] ${cut}`;
    }

    return "(Unnamed Link)";
  }

  static isMacroElement(el) {
    const classes = el.classList;
    if (!classes) return false;
    return (
      classes.contains("macro-link") ||
      classes.contains("macro-button") ||
      classes.contains("link-internal")
    );
  }

  static ensureDomLinkId(el) {
    const existing = el.getAttribute("data-sc-debugger-link-id");
    if (existing) return existing;

    this._domLinkCounter = (this._domLinkCounter || 0) + 1;
    const domId = `scdbg-link-${this._domLinkCounter}`;
    el.setAttribute("data-sc-debugger-link-id", domId);
    return domId;
  }

  static tokenizeMacroArgs(rawArgs) {
    const tokens = [];
    const tokenRegex = /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|`([^`]+)`|\[\[([^\]]+)\]\]|(\S+)/g;
    let match;

    while ((match = tokenRegex.exec(rawArgs)) !== null) {
      const token =
        match[1] != null
          ? match[1]
          : match[2] != null
            ? match[2]
            : match[3] != null
              ? `\`${match[3]}\``
              : match[4] != null
                ? match[4]
                : match[5] != null
                  ? match[5]
                  : "";
      if (token) tokens.push(token);
    }

    return tokens;
  }

  static normalizeMacroToken(token) {
    const value = String(token || "").trim();
    if (!value) return "";

    // Preserve backtick expression as-is so users can see dynamic targets.
    if (value.startsWith("`") && value.endsWith("`")) {
      return value;
    }

    return value;
  }

  static isLikelyPassageTarget(destination) {
    const target = String(destination || "").trim();
    if (!target) return false;
    if (target.startsWith("`") && target.endsWith("`")) return false;
    if (target.includes("$(") || target.includes(";")) return false;
    if (target.toLowerCase().startsWith("http://") || target.toLowerCase().startsWith("https://")) {
      return false;
    }
    return true;
  }

  static getLinkMergeKey(text, destination) {
    return `${String(text || "").trim()}||${String(destination || "").trim()}`;
  }
}

export default PassageAnalyzer;
