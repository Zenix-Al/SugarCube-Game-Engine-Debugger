/**
 * Configuration and state management for the SugarCube Debugger
 */

import { debugWarn } from "./logger.js";

class DebuggerConfig {
  constructor() {
    this.enabled = false;
    this.settings = {
      showUnderlines: true,
      showConditions: true,
      showVariables: true,
      showLinks: true,
      showNavControls: false,
      debugLogging: false,
      forceHistory: false,
      historyMaxStates: 120,
      lastTab: "debug",
      underlineColor: "#00ff00",
      underlineStyle: "dashed",
    };

    // Load from localStorage if available
    this.load();
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  getSetting(key) {
    return this.settings[key] ?? null;
  }

  setSetting(key, value) {
    this.settings[key] = value;
    this.save();
  }

  updateSettings(obj) {
    Object.assign(this.settings, obj);
    this.save();
  }

  getSettings() {
    return { ...this.settings };
  }

  save() {
    try {
      localStorage.setItem("sugarcubeDebugger", JSON.stringify(this.settings));
    } catch (e) {
      debugWarn("Could not save debugger settings:", e);
    }
  }

  load() {
    try {
      const saved = localStorage.getItem("sugarcubeDebugger");
      if (saved) {
        this.settings = Object.assign(this.settings, JSON.parse(saved));
      }
    } catch (e) {
      debugWarn("Could not load debugger settings:", e);
    }
  }
}

export default new DebuggerConfig();
