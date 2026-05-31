/**
 * SugarCube Debugger - Main Entry Point
 * A comprehensive debug panel for SugarCube interactive fiction.
 */

import config from "./config.js";
import DebuggerModal from "./modal.js";
import DebugRenderer from "./renderer.js";
import variableEditor from "./variableEditor.js";
import { setDebugLoggingEnabled, debugWarn } from "./logger.js";
import {
  notify,
  ensureDebuggerStylesInjected,
  applyLinkUnderlines,
  captureClickEvents,
  wireModalLinkNavigation,
  makeToggleButtonDraggable,
} from "./utils.js";

class SugarCubeDebugger {
  constructor() {
    this.uiHost = null;
    this.shadowRoot = null;
    this.modal = null;
    this.isInitialized = false;
    this.toggleBtn = null;
    this.editorUi = null;
    this.debuggerMetaVariableKey = "__scdbg_meta_b3f4a81d9427";
    this.originalHistoryConfig = null;
    this.engineHistoryPatch = null;
  }

  init() {
    if (this.isInitialized) return;

    setDebugLoggingEnabled(Boolean(config.getSetting("debugLogging")));
    this.ensureUiRoot();
    ensureDebuggerStylesInjected(this.shadowRoot);
    this.modal = new DebuggerModal(this.shadowRoot);
    this.createToggleButton();
    this.attachKeyboardShortcuts();
    this.attachPassageChangeListener();

    this.modal.onSettingsChange = (setting, value) => {
      config.setSetting(setting, value);
      this.applySettings();
      this.refreshDebugInfo();
    };

    this.modal.onClose = () => {
      this.cleanup();
    };

    this.isInitialized = true;
    notify(
      "SugarCube Debugger Ready (Press Ctrl+D to toggle)",
      2000,
      this.shadowRoot,
      this.shadowRoot,
    );

    this.applySettings();
  }

  ensureUiRoot() {
    let host = document.getElementById("sc-debugger-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "sc-debugger-host";
      host.style.position = "fixed";
      host.style.right = "0";
      host.style.bottom = "0";
      host.style.width = "220px";
      host.style.height = "130px";
      host.style.overflow = "visible";
      host.style.background = "transparent";
      host.style.zIndex = "2147483647";
      host.style.pointerEvents = "none";
      document.body.appendChild(host);
    }

    if (!host.shadowRoot) {
      host.attachShadow({ mode: "open" });
    }

    this.uiHost = host;
    this.shadowRoot = host.shadowRoot;
  }

  createToggleButton() {
    if (!this.shadowRoot) return;
    if (this.shadowRoot.getElementById("sc-debugger-controls")) return;

    const controls = document.createElement("div");
    controls.id = "sc-debugger-controls";
    controls.className = "sc-debugger-controls";
    controls.style.pointerEvents = "auto";
    controls.innerHTML = `
      <button id="sc-debugger-back-btn" class="sc-debugger-nav-btn" type="button" title="Back (Engine.backward)" hidden>
        &#8592;
      </button>
      <button id="sc-debugger-toggle-btn" type="button" title="Toggle Debugger (Ctrl+D)">D</button>
      <button id="sc-debugger-forward-btn" class="sc-debugger-nav-btn" type="button" title="Forward (Engine.forward)" hidden>
        &#8594;
      </button>
    `;

    controls.addEventListener("click", (event) => {
      const eventTarget = event.target;
      const targetElement =
        eventTarget instanceof Element ? eventTarget : eventTarget?.parentElement || null;
      const button = targetElement?.closest?.("button");
      if (!button) return;
      if (button._scJustDragged) return;

      if (button.id === "sc-debugger-toggle-btn") {
        this.toggle();
        return;
      }

      if (button.id === "sc-debugger-back-btn") {
        this.navigateHistory("backward");
        return;
      }

      if (button.id === "sc-debugger-forward-btn") {
        this.navigateHistory("forward");
      }
    });

    this.shadowRoot.appendChild(controls);
    makeToggleButtonDraggable(controls);

    this.toggleBtn = controls.querySelector("#sc-debugger-toggle-btn");
    this.updateNavControls();
  }

  attachKeyboardShortcuts() {
    const isToggleShortcut = (event) =>
      (event.ctrlKey || event.metaKey) && (event.key === "d" || event.key === "D");

    const stopPropagation = (event) => {
      if (typeof event.stopImmediatePropagation === "function") {
        event.stopImmediatePropagation();
      }
      event.stopPropagation();
    };

    document.addEventListener(
      "keydown",
      (event) => {
        if (isToggleShortcut(event)) {
          event.preventDefault();
          stopPropagation(event);
          this.toggle();
          return;
        }

        if (event.key === "Escape" && this.modal?.isOpen) {
          event.preventDefault();
          stopPropagation(event);
          this.modal.close();
        }
      },
      true,
    );

    const trapModalKeyEvent = (event) => {
      if (!this.modal?.isOpen) return;
      if (isToggleShortcut(event)) return;
      if (event.key === "Escape") return;
      stopPropagation(event);
    };

    this.shadowRoot?.addEventListener("keydown", trapModalKeyEvent);
    this.shadowRoot?.addEventListener("keypress", trapModalKeyEvent);
    this.shadowRoot?.addEventListener("keyup", trapModalKeyEvent);
  }

  attachPassageChangeListener() {
    document.addEventListener(":passageend", () => this.onPassageEnd());
    document.addEventListener(":passagerender", () => this.onPassageEnd());

    if (typeof window.jQuery !== "undefined") {
      window.jQuery(document).on(":passageend.sc-debugger", () => this.onPassageEnd());
    }
  }

  onPassageEnd() {
    this.applySettings();
    if (this.modal?.isOpen) {
      this.refreshDebugInfo();
    }
  }

  toggle() {
    if (this.modal?.isOpen) {
      this.modal.close();
    } else {
      this.open();
    }
  }

  open() {
    if (!this.modal) return;

    this.modal.open();
    this.modal.updateSettings(config.getSettings());
    this.refreshDebugInfo();
    this.applySettings();
    this.shadowRoot?.getElementById("sc-debugger-toggle-btn")?.classList.add("active");
  }

  refreshDebugInfo() {
    if (!this.modal) return;

    this.modal.setContent(DebugRenderer.render(config));
    this.modal.setEditorContent(DebugRenderer.renderVariableEditor());

    const linksWarning =
      "Warning: Link actions try to click the live passage element first. If unavailable, debugger falls back to Engine.play(destination), which may skip original side-effects.";
    this.modal.setLinksExplorerContent(DebugRenderer.renderLinksExplorer(), linksWarning);

    this.bindDebugInfoEvents();
    this.bindEditorEvents();
    this.bindLinksExplorerEvents();
  }

  bindDebugInfoEvents() {
    if (!this.shadowRoot) return;

    const debugOutput = this.shadowRoot.getElementById("sc-debugger-output");
    if (!debugOutput || debugOutput._scDebugInfoBound) return;

    debugOutput._scDebugInfoBound = true;
    debugOutput.addEventListener("click", (event) => {
      const target = event.target;
      const targetElement =
        target instanceof Element ? target : target?.parentElement || null;
      const rowButton = targetElement?.closest?.(".sc-macro-usage-row-btn");
      if (!rowButton || !debugOutput.contains(rowButton)) return;

      const row = rowButton.closest(".sc-macro-usage-row");
      const detailBox = row?.querySelector(".sc-macro-usage-details");
      if (!row || !detailBox) return;

      const isExpanding = !row.classList.contains("is-expanded");
      row.classList.toggle("is-expanded", isExpanding);
      rowButton.setAttribute("aria-expanded", isExpanding ? "true" : "false");

      if (!isExpanding) {
        detailBox.hidden = true;
        return;
      }

      if (!row.dataset.scMacroLoaded) {
        const macroName = row.getAttribute("data-sc-macro-name") || "";
        detailBox.innerHTML = DebugRenderer.renderMacroUsageDetails(macroName);
        row.dataset.scMacroLoaded = "1";
      }

      detailBox.hidden = false;
    });
  }

  bindEditorEvents() {
    if (!this.shadowRoot) return;

    const searchInput = this.shadowRoot.getElementById("sc-var-editor-search");
    const resultsContainer = this.shadowRoot.getElementById("sc-var-editor-results");
    const selectedDiv = this.shadowRoot.getElementById("sc-var-editor-selected");
    const valueInput = this.shadowRoot.getElementById("sc-var-editor-input");
    const saveBtn = this.shadowRoot.getElementById("sc-var-editor-save");
    const resetBtn = this.shadowRoot.getElementById("sc-var-editor-reset");
    const pinBtn = this.shadowRoot.getElementById("sc-var-editor-pin");
    const clearBtn = this.shadowRoot.getElementById("sc-var-editor-clear");
    const statusDiv = this.shadowRoot.getElementById("sc-var-editor-status");
    const loadingDiv = this.shadowRoot.getElementById("sc-var-editor-loading");
    const pinsList = this.shadowRoot.getElementById("sc-var-editor-pins-list");

    if (!searchInput || !resultsContainer || !valueInput) return;

    let searchSeq = 0;
    let searchTimer = null;
    let statusTimer = null;

    const escapeHtml = (text) => DebugRenderer.escapeHtml(String(text || ""));

    const setLoading = (text = "") => {
      if (!loadingDiv) return;
      loadingDiv.textContent = text;
      loadingDiv.hidden = !text;
    };

    const setStatus = (message = "", kind = "") => {
      if (!statusDiv) return;

      statusDiv.classList.remove("success", "error");
      statusDiv.textContent = message;

      if (!message) return;
      if (kind) statusDiv.classList.add(kind);

      if (statusTimer) window.clearTimeout(statusTimer);
      statusTimer = window.setTimeout(() => {
        statusDiv.classList.remove("success", "error");
        statusDiv.textContent = "";
      }, 2200);
    };

    const renderResults = (results, maxResults = 200) => {
      if (!results.length) {
        resultsContainer.innerHTML = `<p class="sc-debugger-empty">No variables found.</p>`;
        return;
      }

      const pinnedSet = new Set(this.getPinnedPaths());
      const shown = results.slice(0, maxResults);
      let html = "";

      if (results.length > maxResults) {
        html += `<p class="sc-debugger-empty">Showing first ${maxResults} results. Refine your search for more precision.</p>`;
      }

      html += shown
        .map((item) => {
          const preview =
            item.valueStr.length > 95 ? `${item.valueStr.slice(0, 95).trimEnd()}...` : item.valueStr;
          const selectedClass = item.path === variableEditor.selectedVar ? " is-selected" : "";
          const pinnedBadge = pinnedSet.has(item.path)
            ? `<span class="sc-var-editor-result-pin">Pinned</span>`
            : "";

          return `
            <button
              type="button"
              class="sc-var-editor-result-item${selectedClass}"
              data-path="${escapeHtml(item.path)}"
              title="${escapeHtml(item.displayPath)}"
            >
              <div class="sc-var-editor-result-name">${escapeHtml(item.displayPath)}</div>
              <div class="sc-var-editor-result-meta">
                <span class="sc-var-editor-result-type">${escapeHtml(item.type)}</span>
                ${pinnedBadge}
              </div>
              <div class="sc-var-editor-result-value">${escapeHtml(preview)}</div>
            </button>
          `;
        })
        .join("");

      resultsContainer.innerHTML = html;
    };

    const updateVisibleResultPinBadges = () => {
      const pinnedSet = new Set(this.getPinnedPaths());
      const items = resultsContainer.querySelectorAll(".sc-var-editor-result-item");
      items.forEach((item) => {
        const path = item.getAttribute("data-path");
        if (!path) return;

        const meta = item.querySelector(".sc-var-editor-result-meta");
        if (!meta) return;

        const badge = meta.querySelector(".sc-var-editor-result-pin");
        const pinned = pinnedSet.has(path);

        if (pinned && !badge) {
          const newBadge = document.createElement("span");
          newBadge.className = "sc-var-editor-result-pin";
          newBadge.textContent = "Pinned";
          meta.appendChild(newBadge);
        }

        if (!pinned && badge) {
          badge.remove();
        }
      });
    };

    const updatePinButton = () => {
      if (!pinBtn) return;

      const selectedPath = this.normalizeVariablePath(variableEditor.selectedVar);
      if (!selectedPath) {
        pinBtn.disabled = true;
        pinBtn.textContent = "Pin";
        pinBtn.classList.remove("is-active");
        pinBtn.setAttribute("aria-pressed", "false");
        return;
      }

      const pinned = this.isPathPinned(selectedPath);
      pinBtn.disabled = false;
      pinBtn.textContent = pinned ? "Unpin" : "Pin";
      pinBtn.classList.toggle("is-active", pinned);
      pinBtn.setAttribute("aria-pressed", pinned ? "true" : "false");
    };

    const renderPinnedList = () => {
      if (!pinsList) return;

      const pinnedPaths = this.getPinnedPaths();
      if (!pinnedPaths.length) {
        pinsList.innerHTML = `<p class="sc-debugger-empty">No pinned variables yet.</p>`;
        return;
      }

      const rows = pinnedPaths
        .map((path) => {
          const value = variableEditor.getVariable(path);
          const type = variableEditor.getValueType(value);
          const selectedClass = path === variableEditor.selectedVar ? " is-selected" : "";
          const displayPath = `$${path}`;
          const preview = variableEditor
            .formatValue(value, { maxChars: 260 })
            .replace(/\s+/g, " ")
            .trim();
          const compactPreview = preview.length > 110 ? `${preview.slice(0, 110).trimEnd()}...` : preview;

          return `
            <div class="sc-var-editor-pin-row${selectedClass}">
              <button
                type="button"
                class="sc-var-editor-result-item sc-var-editor-pin-select${selectedClass}"
                data-path="${escapeHtml(path)}"
                title="${escapeHtml(displayPath)}"
              >
                <div class="sc-var-editor-result-name">${escapeHtml(displayPath)}</div>
                <div class="sc-var-editor-result-meta">
                  <span class="sc-var-editor-result-type">${escapeHtml(type)}</span>
                  <span class="sc-var-editor-result-pin">Pinned</span>
                </div>
                <div class="sc-var-editor-result-value">${escapeHtml(compactPreview || "undefined")}</div>
              </button>
              <button
                type="button"
                class="sc-var-editor-pin-remove"
                data-path="${escapeHtml(path)}"
                title="Remove pin for ${escapeHtml(displayPath)}"
              >
                Unpin
              </button>
            </div>
          `;
        })
        .join("");

      pinsList.innerHTML = rows;
    };

    const handleSearch = () => {
      const query = searchInput.value;
      if (searchTimer) window.clearTimeout(searchTimer);
      const seq = ++searchSeq;

      searchTimer = window.setTimeout(async () => {
        setLoading("Indexing variables...");

        try {
          const results = await variableEditor.searchAsync(query, {
            frameBudgetMs: 6,
            onProgress: ({ processed }) => {
              if (seq !== searchSeq) return;
              setLoading(`Indexing variables... (${processed} scanned)`);
            },
          });

          if (seq !== searchSeq) return;

          setLoading("");
          renderResults(results);
        } catch (error) {
          if (seq !== searchSeq) return;
          setLoading("");
          setStatus(`Search failed: ${error.message}`, "error");
          resultsContainer.innerHTML = `<p class="sc-debugger-empty">Search failed. Check console for details.</p>`;
        }
      }, 150);
    };

    searchInput.addEventListener("input", handleSearch);

    resultsContainer.addEventListener("click", (event) => {
      const target = event.target?.closest?.(".sc-var-editor-result-item");
      if (!target || !resultsContainer.contains(target)) return;

      const path = target.getAttribute("data-path");
      if (!path) return;

      this.selectVariable(path);
      setStatus("");
    });

    saveBtn?.addEventListener("click", () => {
      if (!variableEditor.selectedVar) return;

      try {
        const newValue = variableEditor.parseValue(valueInput.value);
        variableEditor.setValue(variableEditor.selectedVar, newValue);
        this.selectVariable(variableEditor.selectedVar);
        setStatus(`Saved ${variableEditor.selectedVar}`, "success");

        if (searchInput.value.trim()) {
          handleSearch();
        }
      } catch (error) {
        setStatus(`Error: ${error.message}`, "error");
      }
    });

    resetBtn?.addEventListener("click", () => {
      if (!variableEditor.selectedVar) return;
      const currentVal = variableEditor.getVariable(variableEditor.selectedVar);
      valueInput.value = variableEditor.formatValue(currentVal);
    });

    pinBtn?.addEventListener("click", () => {
      const selectedPath = this.normalizeVariablePath(variableEditor.selectedVar);
      if (!selectedPath) return;

      const { pinned, success } = this.togglePinnedPath(selectedPath);
      if (!success) {
        setStatus("Pin storage is not ready yet. Open after SugarCube finishes loading.", "error");
        return;
      }

      renderPinnedList();
      updatePinButton();
      updateVisibleResultPinBadges();
      setStatus(`${pinned ? "Pinned" : "Unpinned"} $${selectedPath}`, "success");
    });

    clearBtn?.addEventListener("click", () => {
      variableEditor.selectedVar = null;
      selectedDiv?.setAttribute("hidden", "");
      searchInput.value = "";
      setLoading("");
      setStatus("");
      updatePinButton();
      resultsContainer.innerHTML = `<p class="sc-debugger-empty">Start typing to search variables.</p>`;
    });

    pinsList?.addEventListener("click", (event) => {
      const removeButton = event.target?.closest?.(".sc-var-editor-pin-remove");
      if (removeButton && pinsList.contains(removeButton)) {
        const path = this.normalizeVariablePath(removeButton.getAttribute("data-path"));
        if (!path) return;

        const success = this.removePinnedPath(path);
        if (!success) {
          setStatus("Could not remove pin from storage.", "error");
          return;
        }

        renderPinnedList();
        updatePinButton();
        updateVisibleResultPinBadges();
        setStatus(`Unpinned $${path}`, "success");
        return;
      }

      const selectButton = event.target?.closest?.(".sc-var-editor-pin-select");
      if (!selectButton || !pinsList.contains(selectButton)) return;

      const path = this.normalizeVariablePath(selectButton.getAttribute("data-path"));
      if (!path) return;

      this.selectVariable(path);
      setStatus("");
    });

    this.editorUi = {
      setStatus,
      updatePinButton,
      renderPinnedList,
      updateVisibleResultPinBadges,
    };

    renderPinnedList();
    updatePinButton();
    if (variableEditor.selectedVar) {
      this.selectVariable(variableEditor.selectedVar);
    }
  }

  selectVariable(path) {
    if (!this.shadowRoot) return;
    const normalizedPath = this.normalizeVariablePath(path);
    if (!normalizedPath) return;

    variableEditor.selectedVar = normalizedPath;

    const pathDisplay = this.shadowRoot.getElementById("sc-var-editor-path-display");
    const currentDisplay = this.shadowRoot.getElementById("sc-var-editor-current-display");
    const valueInput = this.shadowRoot.getElementById("sc-var-editor-input");
    const selectedDiv = this.shadowRoot.getElementById("sc-var-editor-selected");
    const resultsContainer = this.shadowRoot.getElementById("sc-var-editor-results");

    const fullPath = `$${normalizedPath}`;
    const currentValue = variableEditor.getVariable(normalizedPath);
    const formattedValue = variableEditor.formatValue(currentValue);

    if (pathDisplay) {
      pathDisplay.textContent = `Path: ${fullPath}`;
    }

    if (currentDisplay) {
      currentDisplay.textContent = `Current Value:\n${formattedValue}`;
    }

    if (valueInput) {
      valueInput.value = formattedValue;
      valueInput.focus();
    }

    if (selectedDiv) {
      selectedDiv.removeAttribute("hidden");
    }

    if (resultsContainer) {
      resultsContainer.querySelectorAll(".sc-var-editor-result-item").forEach((item) => {
        const isCurrent = item.getAttribute("data-path") === normalizedPath;
        item.classList.toggle("is-selected", isCurrent);
      });
    }

    this.editorUi?.renderPinnedList?.();
    this.editorUi?.updatePinButton?.();
    this.editorUi?.updateVisibleResultPinBadges?.();
  }

  normalizeVariablePath(path) {
    const normalized = String(path || "")
      .trim()
      .replace(/^\$/, "");

    if (!normalized) return "";
    if (normalized === this.debuggerMetaVariableKey) return "";
    if (normalized.startsWith(`${this.debuggerMetaVariableKey}.`)) return "";
    if (normalized.startsWith(`${this.debuggerMetaVariableKey}[`)) return "";
    return normalized;
  }

  getStateVariablesRoot() {
    const root = SugarCube?.State?.variables;
    if (!root || typeof root !== "object") return null;
    return root;
  }

  getDebuggerMetaStore({ create = true } = {}) {
    const root = this.getStateVariablesRoot();
    if (!root) return null;

    let meta = root[this.debuggerMetaVariableKey];
    if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
      if (!create) return null;
      meta = {
        version: 1,
        pins: [],
      };
      root[this.debuggerMetaVariableKey] = meta;
    }

    if (!Array.isArray(meta.pins)) {
      meta.pins = [];
    }

    meta.pins = this.sanitizePinnedPaths(meta.pins);
    return meta;
  }

  sanitizePinnedPaths(paths) {
    if (!Array.isArray(paths)) return [];

    const seen = new Set();
    const cleaned = [];

    for (const rawPath of paths) {
      const path = this.normalizeVariablePath(rawPath);
      if (!path) continue;
      if (seen.has(path)) continue;
      seen.add(path);
      cleaned.push(path);
      if (cleaned.length >= 250) break;
    }

    return cleaned;
  }

  getPinnedPaths() {
    const meta = this.getDebuggerMetaStore({ create: false });
    return Array.isArray(meta?.pins) ? [...meta.pins] : [];
  }

  setPinnedPaths(paths) {
    const meta = this.getDebuggerMetaStore({ create: true });
    if (!meta) return null;

    meta.pins = this.sanitizePinnedPaths(paths);
    variableEditor.invalidateCache();
    return [...meta.pins];
  }

  isPathPinned(path) {
    const normalizedPath = this.normalizeVariablePath(path);
    if (!normalizedPath) return false;
    return this.getPinnedPaths().includes(normalizedPath);
  }

  addPinnedPath(path) {
    const normalizedPath = this.normalizeVariablePath(path);
    if (!normalizedPath) return false;

    const pinned = this.getPinnedPaths();
    if (pinned.includes(normalizedPath)) return true;

    pinned.push(normalizedPath);
    const next = this.setPinnedPaths(pinned);
    return Array.isArray(next) && next.includes(normalizedPath);
  }

  removePinnedPath(path) {
    const normalizedPath = this.normalizeVariablePath(path);
    if (!normalizedPath) return false;

    const pinned = this.getPinnedPaths();
    const next = pinned.filter((item) => item !== normalizedPath);
    if (next.length === pinned.length) return false;

    const updated = this.setPinnedPaths(next);
    return Array.isArray(updated);
  }

  togglePinnedPath(path) {
    const normalizedPath = this.normalizeVariablePath(path);
    if (!normalizedPath) {
      return { pinned: false, success: false };
    }

    if (this.isPathPinned(normalizedPath)) {
      const success = this.removePinnedPath(normalizedPath);
      return { pinned: false, success };
    }

    const success = this.addPinnedPath(normalizedPath);
    return { pinned: true, success };
  }

  bindLinksExplorerEvents() {
    if (!this.shadowRoot) return;

    const searchInput = this.shadowRoot.getElementById("sc-links-search");
    const rowsContainer = this.shadowRoot.getElementById("sc-links-search-results");
    const countLabel = this.shadowRoot.getElementById("sc-links-search-count");
    const emptyLabel = this.shadowRoot.getElementById("sc-links-search-empty");
    const filterButtons = Array.from(
      this.shadowRoot.querySelectorAll("[data-sc-link-filter]"),
    );

    if (!searchInput || !rowsContainer) return;

    const rows = Array.from(rowsContainer.querySelectorAll(".sc-debugger-link"));
    const total = rows.length;
    let activeFilter = "all";

    const updateCount = (shown, query) => {
      if (!countLabel) return;
      const filterLabel = activeFilter === "all" ? "all" : activeFilter;
      const queryLabel = query ? ` and search "${query}"` : "";
      countLabel.textContent = `Showing ${shown} of ${total} links (filter: ${filterLabel}${queryLabel}).`;
    };

    const matchesActiveFilter = (row) => {
      if (activeFilter === "all") return true;

      if (activeFilter === "live" || activeFilter === "hidden") {
        return row.getAttribute("data-sc-visibility") === activeFilter;
      }

      if (activeFilter === "macro" || activeFilter === "link") {
        return row.getAttribute("data-sc-kind") === activeFilter;
      }

      return true;
    };

    const applyFilter = () => {
      const query = String(searchInput.value || "")
        .trim()
        .toLowerCase();

      let shown = 0;
      rows.forEach((row) => {
        const haystack = (
          row.getAttribute("data-sc-search") ||
          row.textContent ||
          ""
        ).toLowerCase();
        const queryMatch = !query || haystack.includes(query);
        const chipMatch = matchesActiveFilter(row);
        const visible = queryMatch && chipMatch;
        row.hidden = !visible;
        if (visible) shown += 1;
      });

      if (emptyLabel) {
        emptyLabel.hidden = shown !== 0;
      }
      updateCount(shown, query);
    };

    searchInput.addEventListener("input", applyFilter);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!searchInput.value) return;
      searchInput.value = "";
      applyFilter();
    });

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const nextFilter = String(button.getAttribute("data-sc-link-filter") || "all")
          .trim()
          .toLowerCase();
        activeFilter = nextFilter || "all";

        filterButtons.forEach((candidate) => {
          candidate.classList.toggle("is-active", candidate === button);
        });

        applyFilter();
      });
    });

    applyFilter();
  }

  resolveEngineObject() {
    return (
      (typeof Engine !== "undefined" && Engine) ||
      (typeof SugarCube !== "undefined" && SugarCube.Engine) ||
      null
    );
  }

  resolveStateObject() {
    return (
      (typeof State !== "undefined" && State) ||
      (typeof SugarCube !== "undefined" && SugarCube.State) ||
      null
    );
  }

  resolveHistoryConfigObject() {
    const root =
      (typeof Config !== "undefined" && Config) ||
      (typeof SugarCube !== "undefined" && SugarCube.Config) ||
      null;

    return root?.history || null;
  }

  sanitizeHistoryMaxStates(value) {
    const parsed = Number.parseInt(String(value ?? ""), 10);
    if (!Number.isFinite(parsed)) return 120;
    return Math.min(Math.max(parsed, 2), 2000);
  }

  captureOriginalHistoryConfig(historyConfig) {
    if (!historyConfig || this.originalHistoryConfig) return;

    this.originalHistoryConfig = {
      controls: historyConfig.controls,
      maxStates: historyConfig.maxStates,
    };
  }

  restoreOriginalHistoryConfig(historyConfig) {
    if (!historyConfig || !this.originalHistoryConfig) return;

    try {
      historyConfig.controls = this.originalHistoryConfig.controls;
    } catch {
      // Ignore if locked by story code.
    }

    try {
      historyConfig.maxStates = this.originalHistoryConfig.maxStates;
    } catch {
      // Ignore if locked by story code.
    }
  }

  unpatchEngineHistoryMethods() {
    const patch = this.engineHistoryPatch;
    if (!patch?.engine) {
      this.engineHistoryPatch = null;
      return;
    }

    const {
      engine,
      originalBackward,
      originalForward,
      patchedBackward,
      patchedForward,
      hadBackward,
      hadForward,
    } = patch;

    if (engine.backward === patchedBackward) {
      try {
        if (hadBackward) {
          engine.backward = originalBackward;
        } else {
          delete engine.backward;
        }
      } catch {
        // Ignore restore failures.
      }
    }

    if (engine.forward === patchedForward) {
      try {
        if (hadForward) {
          engine.forward = originalForward;
        } else {
          delete engine.forward;
        }
      } catch {
        // Ignore restore failures.
      }
    }

    this.engineHistoryPatch = null;
  }

  patchEngineHistoryMethods(engine) {
    if (!engine) return;
    if (this.engineHistoryPatch?.engine === engine) return;

    this.unpatchEngineHistoryMethods();

    const hadBackward = typeof engine.backward === "function";
    const hadForward = typeof engine.forward === "function";
    const originalBackward = hadBackward ? engine.backward : null;
    const originalForward = hadForward ? engine.forward : null;

    const tryOffset = (offset) => {
      if (typeof engine.go === "function") {
        try {
          const goResult = engine.go(offset);
          if (goResult !== false) return true;
        } catch {
          // Ignore and try State.go.
        }
      }

      const state = this.resolveStateObject();
      if (state && typeof state.go === "function") {
        try {
          const goResult = state.go(offset);
          if (goResult !== false) return true;
        } catch {
          // Ignore and return false.
        }
      }

      return false;
    };

    const patchedBackward = (...args) => {
      if (typeof originalBackward === "function") {
        try {
          const result = originalBackward.apply(engine, args);
          if (result !== false) return result;
        } catch {
          // Ignore and use fallback.
        }
      }
      return tryOffset(-1);
    };

    const patchedForward = (...args) => {
      if (typeof originalForward === "function") {
        try {
          const result = originalForward.apply(engine, args);
          if (result !== false) return result;
        } catch {
          // Ignore and use fallback.
        }
      }
      return tryOffset(1);
    };

    try {
      engine.backward = patchedBackward;
      engine.forward = patchedForward;
      this.engineHistoryPatch = {
        engine,
        originalBackward,
        originalForward,
        patchedBackward,
        patchedForward,
        hadBackward,
        hadForward,
      };
    } catch (error) {
      debugWarn("Could not patch engine history methods:", error);
      this.engineHistoryPatch = null;
    }
  }

  applyHistoryOverrides() {
    const historyConfig = this.resolveHistoryConfigObject();
    const forceHistory = Boolean(config.getSetting("forceHistory"));
    const maxStates = this.sanitizeHistoryMaxStates(config.getSetting("historyMaxStates"));

    if (historyConfig) {
      this.captureOriginalHistoryConfig(historyConfig);

      if (forceHistory) {
        try {
          historyConfig.controls = true;
        } catch {
          // Ignore if locked by story code.
        }

        try {
          historyConfig.maxStates = maxStates;
        } catch (error) {
          debugWarn("Could not force Config.history.maxStates:", error);
        }
      } else {
        this.restoreOriginalHistoryConfig(historyConfig);
      }
    }

    const engine = this.resolveEngineObject();
    if (forceHistory && engine) {
      this.patchEngineHistoryMethods(engine);
    } else {
      this.unpatchEngineHistoryMethods();
    }
  }

  applySettings() {
    setDebugLoggingEnabled(Boolean(config.getSetting("debugLogging")));
    this.applyHistoryOverrides();
    applyLinkUnderlines(config);
    captureClickEvents();
    wireModalLinkNavigation(this.shadowRoot);
    this.updateNavControls();
  }

  updateNavControls() {
    if (!this.shadowRoot) return;

    const showNavControls = Boolean(config.getSetting("showNavControls"));
    const forceHistory = Boolean(config.getSetting("forceHistory"));
    const backBtn = this.shadowRoot.getElementById("sc-debugger-back-btn");
    const forwardBtn = this.shadowRoot.getElementById("sc-debugger-forward-btn");
    const state = this.resolveStateObject();

    const canGoBackward =
      typeof state?.length === "number" ? state.length >= 1 : true;
    const canGoForward =
      typeof state?.length === "number" && typeof state?.size === "number"
        ? state.length < state.size
        : true;

    if (backBtn) {
      backBtn.hidden = !showNavControls;
      backBtn.disabled = !forceHistory && !canGoBackward;
    }

    if (forwardBtn) {
      forwardBtn.hidden = !showNavControls;
      forwardBtn.disabled = !forceHistory && !canGoForward;
    }
  }

  navigateHistory(direction) {
    this.applyHistoryOverrides();

    const engine = this.resolveEngineObject();

    if (!engine) {
      debugWarn("SugarCube engine not found for history navigation.");
      return;
    }

    const directionOffset = direction === "backward" ? -1 : 1;

    if (direction === "backward" && typeof engine.backward === "function") {
      const result = engine.backward();
      if (result !== false) return;
    }

    if (direction === "forward" && typeof engine.forward === "function") {
      const result = engine.forward();
      if (result !== false) return;
    }

    if (typeof engine.go === "function") {
      const result = engine.go(directionOffset);
      if (result !== false) return;
    }

    const state = this.resolveStateObject();
    if (state && typeof state.go === "function") {
      const result = state.go(directionOffset);
      if (result !== false) return;
    }

    debugWarn(`History ${direction} navigation failed (no available moment or story blocked it).`);
  }

  cleanup() {
    this.shadowRoot?.getElementById("sc-debugger-toggle-btn")?.classList.remove("active");
  }

  destroy() {
    this.cleanup();
    this.modal?.destroy();
    this.shadowRoot?.getElementById("sc-debugger-controls")?.remove();
    this.isInitialized = false;
  }
}

function boot() {
  const scDebugger = new SugarCubeDebugger();
  scDebugger.applyHistoryOverrides();

  const ensureInit = () => {
    try {
      scDebugger.init();
    } catch (error) {
      debugWarn("SugarCubeDebugger init failed:", error);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureInit, { once: true });
  } else {
    ensureInit();
  }

  if (typeof window.jQuery !== "undefined") {
    window.jQuery(document).one(":storyready", ensureInit);
  }

  window.sugarcubeDebugger = scDebugger;
}

boot();
