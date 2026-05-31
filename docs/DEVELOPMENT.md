# Development Guide - SugarCube Debugger

## Architecture Overview

The debugger follows a modular architecture with clear separation of concerns:

```
┌─────────────────────────────────────┐
│      SugarCubeDebugger (main)       │ ← Main controller class
└──────────────┬──────────────────────┘
               │
      ┌────────┼────────┬──────────────┬────────────┐
      │        │        │              │            │
      ▼        ▼        ▼              ▼            ▼
    Modal  Config  Renderer      PassageAnalyzer  Utils
   (UI)    (State)  (HTML)         (Logic)       (Helpers)
```

## Module Responsibilities

### main.js - Orchestrator

- Initializes all components
- Handles user input (keyboard shortcuts, button clicks)
- Manages modal lifecycle
- Responds to passage changes
- Applies settings to the page

**Class: SugarCubeDebugger**

```javascript
-constructor() -
  init() - // Initialize debugger
  open() - // Open modal
  close() - // Close modal
  toggle() - // Toggle modal state
  refreshDebugInfo() - // Update debug display
  applySettings() - // Apply settings to page
  cleanup() - // Teardown when closing
  destroy(); // Complete removal
```

### config.js - State Management

Singleton pattern for settings persistence.

**Class: DebuggerConfig**

```javascript
-enabled - // Boolean flag
  settings - // Object with user settings
  toggle() - // Toggle enable/disable
  getSetting(key) - // Get a setting
  setSetting(key, val) - // Set a setting
  updateSettings(obj) - // Batch update
  save() - // Save to localStorage
  load(); // Load from localStorage
```

**Settings Object:**

```javascript
{
  showUnderlines: true,
  showConditions: true,
  showVariables: true,
  showLinks: true,
  underlineColor: "#00ff00",
  underlineStyle: "dashed"
}
```

### modal.js - UI Component

Manages modal DOM creation, updates, and destruction.

**Class: DebuggerModal**

```javascript
-isOpen - // Boolean state
  $modal - // jQuery modal element
  $backdrop - // jQuery backdrop element
  onClose - // Callback on close
  onSettingsChange; // Callback on setting change

Methods: -create() - // Create DOM elements
  open() - // Show modal
  close() - // Hide modal
  destroy() - // Remove from DOM
  switchTab(tab) - // Switch between tabs
  updateSettings(obj) - // Update UI with settings
  setContent(html) - // Update debug info display
  attachEventListeners(); // Bind all events
```

### renderer.js - Output Formatter

Converts analyzed data into HTML.

**Class: DebugRenderer (Static)**

```javascript
Static methods:
- render(config)           // Main render function
- renderConditions()       // Format conditions
- renderVariables()        // Format variables
- renderLinks()            // Format links
- renderVariable(key, val) // Single variable
- escapeHtml(text)         // Security: prevent XSS
```

### passageAnalyzer.js - Data Extraction

Analyzes current passage and extracts relevant data.

**Class: PassageAnalyzer (Static)**

```javascript
Static methods:
- analyzeConditions(source)      // Extract if/elseif/else
- getConditionType(text)         // Determine condition type
- getPassageVariables()          // Get story variables ($)
- getTemporaryVariables()        // Get temp variables (_)
- analyzeLinks()                 // Find all links
- getCurrentPassageTitle()       // Get current passage name
- getCurrentPassageSource()      // Get passage source code
```

### utils.js - Helpers

Utility functions for UI and styling.

```javascript
-notify(message, duration) - // Show toast notification
  applyLinkUnderlines(config) - // Apply styling to links
  captureClickEvents(); // Log link clicks to console
```

## Extending the Debugger

### Adding a New Setting

1. **Add to config.js:**

```javascript
// In DebuggerConfig constructor
this.settings = {
  // ... existing settings
  myNewSetting: defaultValue,
};
```

2. **Add to modal.js settings UI:**

```html
<!-- In the settings-tab-pane -->
<label class="sc-debugger-switch">
  <input type="checkbox" id="sc-my-new-setting" />
  <span class="sc-debugger-slider"></span>
  My New Feature
</label>
```

3. **Bind the event in modal.js:**

```javascript
$("#sc-my-new-setting").on("change", (e) =>
  this.handleSettingChange("myNewSetting", e.target.checked),
);
```

4. **Use in main.js:**

```javascript
if (config.getSetting("myNewSetting")) {
  // Do something
}
```

### Adding a New Debug Section

1. **Create analyzer method in passageAnalyzer.js:**

```javascript
static analyzeMyFeature() {
  // Extract and return data
  return { /* data */ };
}
```

2. **Create renderer method in renderer.js:**

```javascript
static renderMyFeature() {
  const data = PassageAnalyzer.analyzeMyFeature();
  let html = `<div class="sc-debugger-section">`;
  // ... format HTML
  html += `</div>`;
  return html;
}
```

3. **Add to main render in renderer.js:**

```javascript
static render(config) {
  // ... existing sections

  if (config.getSetting("showMyFeature")) {
    html += this.renderMyFeature();
  }

  return html;
}
```

### Adding New Styling

Add to **styles.css** using the `sc-debugger-` prefix:

```css
.sc-debugger-my-element {
  /* Your styles */
}
```

## Event Flow

### Opening the Debugger

1. User presses Ctrl+D or clicks 🐛 button
2. `toggle()` called → `open()`
3. `modal.open()` creates DOM
4. `refreshDebugInfo()` calls `DebugRenderer.render()`
5. `applySettings()` applies underlines and event handlers
6. Modal displayed to user

### Updating on Passage Change

1. SugarCube triggers `:passageend` event
2. `attachPassageChangeListener()` handler fires
3. `refreshDebugInfo()` updates modal content
4. New passage data displayed

### Closing the Debugger

1. User presses Esc or clicks close button
2. `modal.close()` called
3. `cleanup()` removes underlines and unbinds events
4. Modal DOM removed from page
5. Button state updated

## Testing the Build

After making changes:

```bash
# Development build with watch
npm run dev

# One-time build
npm run build

# Production build (minified)
npm run minify
```

The output file `dist/debugger.js` can be included in a SugarCube story.

## Performance Considerations

- **Debounce updates** on rapid passage changes if needed
- **Limit variable display** for large data structures (use JSON.stringify with limits)
- **Cache analyzed data** if analyzing same passage multiple times
- **Event delegation** used for efficient link handling

## Security

- **HTML escaping** in `renderer.js` prevents XSS attacks
- **localStorage** only stores safe settings (no code execution)
- **Event namespacing** (`sc-debugger`) prevents conflicts

## Debugging the Debugger

Access from browser console:

```javascript
// Check if initialized
window.sugarcubeDebugger.isInitialized;

// Check current settings
window.sugarcubeDebugger.config.settings;

// Manually refresh display
window.sugarcubeDebugger.refreshDebugInfo();

// Check modal state
window.sugarcubeDebugger.modal.isOpen;

// Force close
window.sugarcubeDebugger.modal.close();
```

## Common Tasks

### Change Color Scheme

Edit `styles.css` and replace `#00ff00` with your color throughout.

### Add More Condition Types

Update regex in `passageAnalyzer.js` `analyzeConditions()` method.

### Customize Modal Size

Edit `.sc-debugger-modal` in `styles.css`.

### Add Auto-Open on Error

In `main.js` init(), listen to story errors and auto-open modal.

## Performance Tips

1. Use `config.getSetting()` instead of accessing `config.settings` directly
2. Cache DOM selectors if used multiple times
3. Use CSS for animations rather than jQuery animations
4. Minimize regex operations on large passage text

## Contributing

When adding features:

- Follow existing naming conventions
- Use `sc-debugger-` prefix for CSS
- Add JSDoc comments to functions
- Keep modules focused and single-purpose
- Test keyboard shortcuts still work
- Verify cleanup happens on close
