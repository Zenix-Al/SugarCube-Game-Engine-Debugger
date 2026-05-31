/**
 * Renders debug information to the modal.
 */

import PassageAnalyzer from "./passageAnalyzer.js";

class DebugRenderer {
  static render(config) {
    const sections = [this.renderPassageOverview(), this.renderPassageMetadata(), this.renderMacroUsage()];

    if (config.getSetting("showConditions")) {
      sections.push(this.renderConditions());
    }

    if (config.getSetting("showVariables")) {
      sections.push(this.renderVariables());
    }

    return sections.join("");
  }

  static renderPassageOverview() {
    const title = PassageAnalyzer.getCurrentPassageTitle();

    return `
      <section class="sc-debugger-section sc-debugger-section-passage">
        <h3 class="sc-debugger-passage-heading">Current Passage</h3>
        <div class="sc-debugger-passage-name">${this.escapeHtml(String(title || "(Unknown Passage)"))}</div>
      </section>
    `;
  }

  static renderLinksExplorer() {
    const links = PassageAnalyzer.analyzeAllLinks();
    const sorted = [...links].sort((a, b) => {
      const av = a.isVisible ? 0 : 1;
      const bv = b.isVisible ? 0 : 1;
      if (av !== bv) return av - bv;
      return String(a.destination || "").localeCompare(String(b.destination || ""));
    });

    if (!sorted.length) {
      return `
        <section class="sc-debugger-section">
          <h4 class="sc-debugger-section-title">Detected Links</h4>
          <p class="sc-debugger-empty">No links detected in this passage.</p>
        </section>
      `;
    }

    const rows = sorted
      .map((link) => {
        const visibility = link.isVisible ? "LIVE" : "HIDDEN";
        const origin = link.origin === "source" ? "SOURCE" : "DOM";
        const kind = link.isMacro ? "MACRO" : "LINK";
        const destination = String(link.destination || "").trim();
        const linkText = String(link.text || "").trim() || destination;
        const interaction = this.getLinkInteraction(link, destination);
        const searchText = `${linkText} ${destination} ${visibility} ${origin} ${kind}`.toLowerCase();
        const kindKey = kind.toLowerCase();
        const visibilityKey = visibility.toLowerCase();

        return `
          <article
            class="sc-debugger-link ${interaction.clickable ? "sc-debugger-link-clickable" : ""}"
            ${this.getLinkInteractionAttributes(interaction)}
            data-sc-search="${this.escapeHtml(searchText)}"
            data-sc-kind="${this.escapeHtml(kindKey)}"
            data-sc-visibility="${this.escapeHtml(visibilityKey)}"
          >
            <header class="sc-link-header">
              <span class="sc-link-label">${kind}</span>
              <span class="sc-link-label sc-link-visibility">${visibility}</span>
              <span class="sc-link-label sc-link-origin">${origin}</span>
            </header>
            <div class="sc-link-text">${this.escapeHtml(linkText)}</div>
            <div class="sc-link-dest">${this.escapeHtml(interaction.description)}</div>
          </article>
        `;
      })
      .join("");

    return `
      <section class="sc-debugger-section">
        <h4 class="sc-debugger-section-title">Detected Links</h4>
        <div class="sc-var-editor-search">
          <label class="sc-var-editor-label" for="sc-links-search">Filter Links</label>
          <input
            type="search"
            id="sc-links-search"
            autocomplete="off"
            spellcheck="false"
            placeholder="Filter by text, destination, type, or visibility..."
          />
        </div>
        <div class="sc-links-filter-bar" id="sc-links-filter-bar">
          <button type="button" class="sc-var-editor-btn sc-links-filter-btn is-active" data-sc-link-filter="all">All</button>
          <button type="button" class="sc-var-editor-btn sc-links-filter-btn" data-sc-link-filter="live">Live</button>
          <button type="button" class="sc-var-editor-btn sc-links-filter-btn" data-sc-link-filter="hidden">Hidden</button>
          <button type="button" class="sc-var-editor-btn sc-links-filter-btn" data-sc-link-filter="macro">Macro</button>
          <button type="button" class="sc-var-editor-btn sc-links-filter-btn" data-sc-link-filter="link">Link</button>
        </div>
        <p class="sc-debugger-empty" id="sc-links-search-count">Showing ${sorted.length} of ${sorted.length} links.</p>
        <p class="sc-debugger-empty" id="sc-links-search-empty" hidden>No links match this filter.</p>
        <div class="sc-debugger-links-list" id="sc-links-search-results">${rows}</div>
      </section>
    `;
  }

  static renderConditions() {
    const source = PassageAnalyzer.getCurrentPassageSource();
    const analysis = PassageAnalyzer.analyzeConditionBlocks(source);

    if (!analysis.found) {
      return `
        <section class="sc-debugger-section">
          <h4 class="sc-debugger-section-title">Logic Conditions</h4>
          <p class="sc-debugger-empty">No if/else conditions found in the current passage.</p>
        </section>
      `;
    }

    const blocks = analysis.blocks
      .map((block) => {
        const branches = block.branches
          .map((branch) => {
            const typeClass = `sc-cond-${branch.type}`;
            const readableType = String(branch.type || "unknown").toUpperCase();
            const conditionText =
              branch.type === "else"
                ? "Fallback branch"
                : branch.condition
                  ? `Condition: ${branch.condition}`
                  : "Condition: (not provided)";
            const summary = branch.summary || {};
            const metrics = [
              `${summary.textChars || 0} text chars`,
              `${summary.words || 0} words`,
              `${summary.macroCount || 0} macros`,
              `${summary.linkCount || 0} links`,
              `Vars: ${this.formatVariableChipText(summary.storyVars, summary.tempVars)}`,
            ].join(" | ");

            return `
              <div class="sc-debugger-condition ${typeClass}">
                <span class="sc-cond-type">${this.escapeHtml(readableType)}</span>
                <div>
                  <div class="sc-cond-expression">${this.escapeHtml(conditionText)}</div>
                  <div class="sc-cond-meta">${this.escapeHtml(metrics)}</div>
                  <code>${this.escapeHtml(summary.preview || "(No branch body content.)")}</code>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="sc-debugger-var-group">
            <h5>IF Block #${block.id}${block.depth > 0 ? ` (nested depth ${block.depth})` : ""}</h5>
            <div class="sc-debugger-conditions-list">${branches}</div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="sc-debugger-section">
        <h4 class="sc-debugger-section-title">Logic Conditions</h4>
        ${blocks}
      </section>
    `;
  }

  static renderVariables() {
    const { storyValues, tempValues } = PassageAnalyzer.getReferencedVariables();
    const hasStory = Object.keys(storyValues).length > 0;
    const hasTemp = Object.keys(tempValues).length > 0;

    if (!hasStory && !hasTemp) {
      return `
        <section class="sc-debugger-section">
          <h4 class="sc-debugger-section-title">Referenced Variables</h4>
          <p class="sc-debugger-empty">No variables referenced in this passage.</p>
        </section>
      `;
    }

    let html = `
      <section class="sc-debugger-section">
        <h4 class="sc-debugger-section-title">Referenced Variables</h4>
    `;

    if (hasStory) {
      html += `
        <div class="sc-debugger-var-group">
          <h5>Story Variables ($)</h5>
          <div class="sc-debugger-variables-list">
            ${Object.entries(storyValues)
              .map(([key, value]) => this.renderVariable(key, value))
              .join("")}
          </div>
        </div>
      `;
    }

    if (hasTemp) {
      html += `
        <div class="sc-debugger-var-group">
          <h5>Temporary Variables (_)</h5>
          <div class="sc-debugger-variables-list">
            ${Object.entries(tempValues)
              .map(([key, value]) => this.renderVariable(key, value))
              .join("")}
          </div>
        </div>
      `;
    }

    html += "</section>";
    return html;
  }

  static renderVariable(key, value) {
    const type = this.getValueType(value);
    const preview = this.formatValue(value, { maxChars: 400 });

    return `
      <article class="sc-debugger-variable">
        <span class="sc-var-name">${this.escapeHtml(String(key || ""))}</span>
        <span class="sc-var-type sc-var-${this.escapeHtml(type)}">${this.escapeHtml(type)}</span>
        <code class="sc-var-value">${this.escapeHtml(preview)}</code>
      </article>
    `;
  }

  static renderPassageMetadata() {
    const meta = PassageAnalyzer.getPassageMetadata();
    const tagsText = meta.tags.length ? meta.tags.join(", ") : "(none)";
    const turnsText = meta.turns == null ? "n/a" : String(meta.turns);
    const histLenText = meta.historyLength == null ? "n/a" : String(meta.historyLength);
    const histSizeText = meta.historySize == null ? "n/a" : String(meta.historySize);

    return `
      <section class="sc-debugger-section">
        <h4 class="sc-debugger-section-title">Passage Metadata</h4>
        <div class="sc-debugger-variables-list">
          <article class="sc-debugger-variable">
            <span class="sc-var-name">Tags</span>
            <span class="sc-var-type">meta</span>
            <code class="sc-var-value">${this.escapeHtml(tagsText)}</code>
          </article>
          <article class="sc-debugger-variable">
            <span class="sc-var-name">Turns</span>
            <span class="sc-var-type">meta</span>
            <code class="sc-var-value">${this.escapeHtml(turnsText)}</code>
          </article>
          <article class="sc-debugger-variable">
            <span class="sc-var-name">History</span>
            <span class="sc-var-type">meta</span>
            <code class="sc-var-value">${this.escapeHtml(`${histLenText} / ${histSizeText}`)}</code>
          </article>
          <article class="sc-debugger-variable">
            <span class="sc-var-name">Source Size</span>
            <span class="sc-var-type">meta</span>
            <code class="sc-var-value">${this.escapeHtml(`${meta.sourceChars} chars`)}</code>
          </article>
        </div>
      </section>
    `;
  }

  static renderMacroUsage() {
    const source = PassageAnalyzer.getCurrentPassageSource();
    const usage = PassageAnalyzer.analyzeMacroUsage(source);
    if (!usage.length) {
      return `
        <section class="sc-debugger-section">
          <h4 class="sc-debugger-section-title">Macro Usage</h4>
          <p class="sc-debugger-empty">No macros detected in this passage source.</p>
        </section>
      `;
    }

    const items = usage
      .slice(0, 20)
      .map((item) => {
        const classification = this.classifyMacro(item.name);
        const usageBits = [`${item.count} total`];
        if (item.openingCount > 0) usageBits.push(`open ${item.openingCount}`);
        if (item.closingCount > 0) usageBits.push(`close ${item.closingCount}`);
        usageBits.push(classification.detail);

        return `
          <article class="sc-macro-usage-row" data-sc-macro-name="${this.escapeHtml(item.name)}">
            <button type="button" class="sc-macro-usage-row-btn" aria-expanded="false">
              <span class="sc-var-name">${this.escapeHtml(`<<${item.name}>>`)}</span>
              <span class="sc-var-type">${this.escapeHtml(classification.label)}</span>
              <code class="sc-var-value">${this.escapeHtml(usageBits.join(" | "))}</code>
            </button>
            <div class="sc-macro-usage-details" hidden></div>
          </article>
        `;
      })
      .join("");

    return `
      <section class="sc-debugger-section">
        <h4 class="sc-debugger-section-title">Macro Usage</h4>
        <p class="sc-debugger-empty">Top ${Math.min(usage.length, 20)} macros in this passage source.</p>
        <div class="sc-debugger-variables-list">${items}</div>
      </section>
    `;
  }

  static renderMacroUsageDetails(macroName) {
    const source = PassageAnalyzer.getCurrentPassageSource();
    const details = PassageAnalyzer.getMacroDetails(source, macroName, {
      maxSnippets: 6,
      snippetRadius: 190,
    });

    if (!details.total) {
      return `<p class="sc-debugger-empty">No occurrences found for <<${this.escapeHtml(macroName)}>>.</p>`;
    }

    const storyVars = details.variables.story.map((name) => `$${name}`);
    const tempVars = details.variables.temp.map((name) => `_${name}`);
    const varText =
      storyVars.length || tempVars.length
        ? [...storyVars, ...tempVars].join(", ")
        : "(none)";

    const snippets = details.snippets
      .map(
        (entry, idx) => `
          <article class="sc-macro-usage-snippet">
            <div class="sc-macro-usage-snippet-title">Occurrence ${idx + 1} at char ${entry.index}</div>
            <code>${this.escapeHtml(entry.text)}</code>
          </article>
        `,
      )
      .join("");

    return `
      <div class="sc-macro-usage-detail-meta">
        <span>Total: ${details.total}</span>
        <span>Open: ${details.opening}</span>
        <span>Close: ${details.closing}</span>
      </div>
      <div class="sc-macro-usage-detail-vars">Variables referenced in passage: ${this.escapeHtml(varText)}</div>
      <div class="sc-macro-usage-snippets">${snippets || `<p class="sc-debugger-empty">No snippets available.</p>`}</div>
    `;
  }

  static classifyMacro(name) {
    const key = String(name || "").toLowerCase();
    const table = {
      if: { label: "logic", detail: "Conditional branch start." },
      elseif: { label: "logic", detail: "Conditional branch continuation." },
      else: { label: "logic", detail: "Conditional fallback branch." },
      switch: { label: "logic", detail: "Multi-branch selection." },
      case: { label: "logic", detail: "Switch case branch." },
      default: { label: "logic", detail: "Switch fallback branch." },
      set: { label: "state", detail: "Writes state variables." },
      unset: { label: "state", detail: "Removes variable values." },
      remember: { label: "state", detail: "Stores persistent value." },
      forget: { label: "state", detail: "Clears persistent value." },
      link: { label: "ui", detail: "Interactive text link block." },
      button: { label: "ui", detail: "Interactive button block." },
      linkappend: { label: "ui", detail: "Link that appends content." },
      linkreplace: { label: "ui", detail: "Link that replaces content." },
      linkrepeat: { label: "ui", detail: "Link that can run repeatedly." },
      goto: { label: "nav", detail: "Navigates to another passage." },
      linkgoto: { label: "nav", detail: "Link with explicit destination passage." },
      back: { label: "nav", detail: "Moves backward in history." },
      return: { label: "nav", detail: "Returns to prior passage context." },
      include: { label: "content", detail: "Injects another passage content." },
      display: { label: "content", detail: "Displays another passage." },
      print: { label: "output", detail: "Renders expression output." },
      script: { label: "code", detail: "Runs JavaScript block." },
      widget: { label: "code", detail: "Defines reusable macro widget." },
      timed: { label: "timing", detail: "Schedules delayed content." },
      repeat: { label: "timing", detail: "Repeats timed content block." },
      stop: { label: "timing", detail: "Stops repeat/timed behavior." },
    };

    return table[key] || { label: "macro", detail: "Custom or less-common macro." };
  }

  static formatVariableChipText(storyVars, tempVars) {
    const story = Array.isArray(storyVars) ? storyVars.map((name) => `$${name}`) : [];
    const temp = Array.isArray(tempVars) ? tempVars.map((name) => `_${name}`) : [];
    const all = [...story, ...temp];
    if (!all.length) return "(none)";
    if (all.length <= 6) return all.join(", ");
    return `${all.slice(0, 6).join(", ")}, +${all.length - 6} more`;
  }

  static renderVariableEditor() {
    return `
      <section class="sc-debugger-section sc-var-editor-shell">
        <h4 class="sc-debugger-section-title">Search And Edit Variables</h4>
        <p class="sc-var-editor-hint">Select a variable entry to edit it. Deep object and array paths are supported.</p>

        <div class="sc-var-editor-search">
          <label class="sc-var-editor-label" for="sc-var-editor-search">Search</label>
          <input
            type="search"
            id="sc-var-editor-search"
            autocomplete="off"
            spellcheck="false"
            placeholder="Try stamina, inventory[0], or nested key names..."
          />
        </div>

        <div class="sc-var-editor-loading" id="sc-var-editor-loading" hidden></div>

        <div class="sc-var-editor-results" id="sc-var-editor-results">
          <p class="sc-debugger-empty">Start typing to search variables.</p>
        </div>

        <div class="sc-var-editor-selected" id="sc-var-editor-selected" hidden>
          <h5 class="sc-var-editor-selected-title">Selected Variable</h5>
          <div class="sc-var-editor-path" id="sc-var-editor-path-display"></div>
          <div class="sc-var-editor-current" id="sc-var-editor-current-display"></div>

          <div class="sc-var-editor-input-group">
            <label for="sc-var-editor-input">New Value</label>
            <textarea
              id="sc-var-editor-input"
              rows="6"
              spellcheck="false"
              placeholder="Enter plain text, number, true/false, null, or JSON."
            ></textarea>
          </div>

          <div class="sc-var-editor-buttons">
            <button id="sc-var-editor-save" class="sc-var-editor-btn sc-var-editor-btn-save" type="button">Save</button>
            <button id="sc-var-editor-reset" class="sc-var-editor-btn sc-var-editor-btn-reset" type="button">Reset</button>
            <button id="sc-var-editor-pin" class="sc-var-editor-btn" type="button" title="Pin selected variable for quick access">Pin</button>
            <button id="sc-var-editor-clear" class="sc-var-editor-btn sc-var-editor-btn-clear" type="button">Clear</button>
          </div>

          <div id="sc-var-editor-status" role="status" aria-live="polite"></div>
        </div>

        <div class="sc-var-editor-pins" id="sc-var-editor-pins">
          <h5 class="sc-var-editor-selected-title">Pinned Variables</h5>
          <div class="sc-var-editor-results" id="sc-var-editor-pins-list">
            <p class="sc-debugger-empty">No pinned variables yet.</p>
          </div>
        </div>
      </section>
    `;
  }

  static getValueType(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    return typeof value;
  }

  static getLinkInteraction(link, destination) {
    const isExpressionDestination = destination.startsWith("`") && destination.endsWith("`");
    const isMacroPlaceholder = !destination || destination === "Executes Code/Macro";

    if (link?.domId) {
      const isMacroAction = isMacroPlaceholder || isExpressionDestination;

      return {
        clickable: true,
        actionType: "dom-click",
        domId: String(link.domId),
        destination: destination || "",
        description: isMacroAction
          ? "Action: DOM click (runs live macro/script)"
          : `Target: ${destination}`,
      };
    }

    const isNavigableDestination =
      destination.length > 0 &&
      destination !== "Executes Code/Macro" &&
      !destination.includes("$(") &&
      !destination.includes(";") &&
      !(destination.startsWith("`") && destination.endsWith("`"));

    if (isNavigableDestination) {
      return {
        clickable: true,
        actionType: "navigate",
        domId: "",
        destination,
        description: `Target: ${destination}`,
      };
    }

    return {
      clickable: false,
      actionType: "none",
      domId: "",
      destination: "",
      description: isExpressionDestination
        ? `Dynamic target expression: ${destination}`
        : isMacroPlaceholder
          ? "Action: Macro or script (no direct passage target)"
          : `Target: ${destination}`,
    };
  }

  static getLinkInteractionAttributes(interaction) {
    if (!interaction?.clickable) return "";

    const attrs = [`data-sc-action="${this.escapeHtml(interaction.actionType)}"`];
    if (interaction.destination) {
      attrs.push(`data-sc-destination="${this.escapeHtml(interaction.destination)}"`);
    }
    if (interaction.domId) {
      attrs.push(`data-sc-dom-id="${this.escapeHtml(interaction.domId)}"`);
    }

    return attrs.join(" ");
  }

  static formatValue(value, { maxChars = 2000 } = {}) {
    let formatted;

    if (typeof value === "string") {
      formatted = value;
    } else if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
      formatted = String(value);
    } else if (value === null) {
      formatted = "null";
    } else if (typeof value === "undefined") {
      formatted = "undefined";
    } else if (typeof value === "function") {
      formatted = "[Function]";
    } else {
      formatted = this.safeStringify(value, 2);
    }

    if (formatted.length > maxChars) {
      return `${formatted.slice(0, maxChars)}...`;
    }
    return formatted;
  }

  static safeStringify(value, spacing = 0) {
    const seen = new WeakSet();
    try {
      return JSON.stringify(
        value,
        (key, current) => {
          if (typeof current === "function") {
            return "[Function]";
          }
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

  static escapeHtml(text) {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return String(text).replace(/[&<>"']/g, (char) => map[char]);
  }
}

export default DebugRenderer;
