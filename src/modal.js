/**
 * Modal UI management for the debugger panel (no jQuery dependency)
 */

class DebuggerModal {
  constructor(mountRoot = document.body) {
    this.isOpen = false;
    this.modalEl = null;
    this.backdropEl = null;
    this.onClose = null;
    this.onSettingsChange = null;
    this.mountRoot = mountRoot;
    this.suppressSettingSync = false;
  }

  create() {
    // Backdrop
    const backdrop = document.createElement("div");
    backdrop.id = "sc-debugger-backdrop";
    backdrop.className = "sc-debugger-backdrop";
    backdrop.addEventListener("click", () => this.close());

    // Modal
    const modal = document.createElement("div");
    modal.id = "sc-debugger-modal";
    modal.className = "sc-debugger-modal";
    modal.innerHTML = `
      <div class="sc-debugger-header">
        <h2>SugarCube Debugger</h2>
        <button class="sc-debugger-close" id="sc-debugger-close-btn" type="button" aria-label="Close debugger">&times;</button>
      </div>
      <div class="sc-debugger-tabs">
        <button class="sc-debugger-tab-btn active" data-tab="debug" type="button">Debug Info</button>
        <button class="sc-debugger-tab-btn" data-tab="editor" type="button">Editor</button>
        <button class="sc-debugger-tab-btn" data-tab="links" type="button">Links</button>
        <button class="sc-debugger-tab-btn" data-tab="settings" type="button">Settings</button>
      </div>
      <div class="sc-debugger-content">
        <div id="sc-debugger-debug-tab" class="sc-debugger-tab-pane active">
          <div id="sc-debugger-output"></div>
        </div>
        <div id="sc-debugger-editor-tab" class="sc-debugger-tab-pane">
          <div id="sc-debugger-editor-output"></div>
        </div>
        <div id="sc-debugger-links-tab" class="sc-debugger-tab-pane">
          <div class="sc-debugger-warning" id="sc-debugger-links-warning"></div>
          <div id="sc-debugger-links-explorer"></div>
        </div>
        <div id="sc-debugger-settings-tab" class="sc-debugger-tab-pane">
          <div class="sc-debugger-settings-group">
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-show-underlines" />
              <span class="sc-debugger-slider"></span>
              Show Link Underlines
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-show-conditions" />
              <span class="sc-debugger-slider"></span>
              Show Conditions
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-show-variables" />
              <span class="sc-debugger-slider"></span>
              Show Variables
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-show-links" />
              <span class="sc-debugger-slider"></span>
              Show Links In Debug Tab
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-show-nav-controls" />
              <span class="sc-debugger-slider"></span>
              Show Back/Forward Buttons
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-debug-logging" />
              <span class="sc-debugger-slider"></span>
              Debug Logging (Console)
            </label>
            <label class="sc-debugger-switch">
              <input type="checkbox" id="sc-force-history" />
              <span class="sc-debugger-slider"></span>
              Force Enable History Navigation
            </label>
          </div>
          <div class="sc-debugger-number-group">
            <label for="sc-history-max-states">Forced History Max States:</label>
            <input
              type="number"
              id="sc-history-max-states"
              class="sc-debugger-number-input"
              min="2"
              max="2000"
              step="1"
              value="120"
            />
            <p class="sc-debugger-setting-note">
              Applies to future turns. Use at least 2 states for usable back/forward history.
            </p>
          </div>
          <div class="sc-debugger-color-group">
            <label for="sc-underline-color">Underline Color:</label>
            <input type="color" id="sc-underline-color" value="#00ff00" />
          </div>
        </div>
      </div>
    `;

    this.mountRoot.append(backdrop, modal);

    this.backdropEl = backdrop;
    this.modalEl = modal;

    this.attachEventListeners();
  }

  attachEventListeners() {
    const modal = this.modalEl;
    if (!modal) return;

    const closeBtn = modal.querySelector("#sc-debugger-close-btn");
    closeBtn?.addEventListener("click", () => this.close());

    modal.querySelectorAll(".sc-debugger-tab-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const tab = e.currentTarget?.getAttribute("data-tab");
        if (tab) this.switchTab(tab);
      });
    });

    const bindCheckbox = (id, setting) => {
      const el = modal.querySelector(id);
      el?.addEventListener("change", (e) => {
        const checked = e.target?.checked ?? false;
        this.handleSettingChange(setting, checked);
      });
    };

    bindCheckbox("#sc-show-underlines", "showUnderlines");
    bindCheckbox("#sc-show-conditions", "showConditions");
    bindCheckbox("#sc-show-variables", "showVariables");
    bindCheckbox("#sc-show-links", "showLinks");
    bindCheckbox("#sc-show-nav-controls", "showNavControls");
    bindCheckbox("#sc-debug-logging", "debugLogging");
    bindCheckbox("#sc-force-history", "forceHistory");

    const historyMaxInput = modal.querySelector("#sc-history-max-states");
    historyMaxInput?.addEventListener("change", (e) => {
      const raw = Number.parseInt(String(e.target?.value ?? ""), 10);
      const nextValue = Number.isFinite(raw) ? Math.min(Math.max(raw, 2), 2000) : 120;
      e.target.value = String(nextValue);
      this.handleSettingChange("historyMaxStates", nextValue);
    });

    const color = modal.querySelector("#sc-underline-color");
    color?.addEventListener("change", (e) => {
      this.handleSettingChange("underlineColor", e.target?.value);
    });
  }

  handleSettingChange(setting, value) {
    if (this.onSettingsChange) {
      this.onSettingsChange(setting, value);
    }
  }

  switchTab(tab) {
    if (!this.modalEl) return;
    const normalized = ["debug", "editor", "links", "settings"].includes(tab) ? tab : "debug";

    this.modalEl
      .querySelectorAll(".sc-debugger-tab-pane")
      .forEach((el) => el.classList.remove("active"));
    this.modalEl
      .querySelectorAll(".sc-debugger-tab-btn")
      .forEach((el) => el.classList.remove("active"));

    this.modalEl.querySelector(`#sc-debugger-${normalized}-tab`)?.classList.add("active");
    this.modalEl.querySelector(`[data-tab="${normalized}"]`)?.classList.add("active");

    if (!this.suppressSettingSync) {
      this.handleSettingChange("lastTab", normalized);
    }
  }

  updateSettings(settings) {
    if (!this.modalEl) return;

    const setChecked = (id, val) => {
      const el = this.modalEl.querySelector(id);
      if (el) el.checked = Boolean(val);
    };

    setChecked("#sc-show-underlines", settings.showUnderlines);
    setChecked("#sc-show-conditions", settings.showConditions);
    setChecked("#sc-show-variables", settings.showVariables);
    setChecked("#sc-show-links", settings.showLinks);
    setChecked("#sc-show-nav-controls", settings.showNavControls);
    setChecked("#sc-debug-logging", settings.debugLogging);
    setChecked("#sc-force-history", settings.forceHistory);

    const historyMaxInput = this.modalEl.querySelector("#sc-history-max-states");
    if (historyMaxInput) {
      const raw = Number.parseInt(String(settings.historyMaxStates ?? 120), 10);
      const clamped = Number.isFinite(raw) ? Math.min(Math.max(raw, 2), 2000) : 120;
      historyMaxInput.value = String(clamped);
    }

    const color = this.modalEl.querySelector("#sc-underline-color");
    if (color) color.value = settings.underlineColor;

    this.suppressSettingSync = true;
    this.switchTab(settings.lastTab || "debug");
    this.suppressSettingSync = false;
  }

  setContent(html) {
    if (!this.modalEl) return;
    const out = this.modalEl.querySelector("#sc-debugger-output");
    if (out) out.innerHTML = html;
  }

  setEditorContent(html) {
    if (!this.modalEl) return;
    const out = this.modalEl.querySelector("#sc-debugger-editor-output");
    if (out) out.innerHTML = html;
  }

  setLinksExplorerContent(html, warningText) {
    if (!this.modalEl) return;
    const out = this.modalEl.querySelector("#sc-debugger-links-explorer");
    if (out) out.innerHTML = html;

    const warn = this.modalEl.querySelector("#sc-debugger-links-warning");
    if (warn) warn.textContent = warningText || "";
  }

  open() {
    if (!this.modalEl) {
      this.create();
    }
    if (this.backdropEl) this.backdropEl.style.display = "block";
    if (this.modalEl) this.modalEl.style.display = "flex";
    this.isOpen = true;
  }

  close() {
    if (this.backdropEl) {
      this.backdropEl.remove();
      this.backdropEl = null;
    }
    if (this.modalEl) {
      this.modalEl.remove();
      this.modalEl = null;
    }

    this.isOpen = false;

    if (this.onClose) {
      this.onClose();
    }
  }

  destroy() {
    if (this.backdropEl) {
      this.backdropEl.remove();
      this.backdropEl = null;
    }
    if (this.modalEl) {
      this.modalEl.remove();
      this.modalEl = null;
    }
    this.isOpen = false;
  }
}

export default DebuggerModal;

