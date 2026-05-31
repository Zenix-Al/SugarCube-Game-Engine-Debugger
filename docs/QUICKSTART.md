# Quick Start Guide - SugarCube Debugger

## What's New

✨ **Complete Refactor from Monolith to Modular Project**

Your debugger has been restructured from a single `main.js` file into a modern, professional project with:

### 📦 Project Structure

```
SugarCubeDebugger/
├── src/
│   ├── main.js              # Entry point (SugarCubeDebugger class)
│   ├── config.js            # Settings management (localStorage)
│   ├── modal.js             # Modal UI component
│   ├── renderer.js          # Debug info rendering
│   ├── passageAnalyzer.js   # Passage analysis logic
│   ├── styles.css           # All styling
│   └── utils.js             # Helper functions
├── dist/                    # Built output (create after npm run build)
├── package.json             # esbuild config
├── README.md                # Full documentation
└── SETUP.html               # Setup instructions
```

### 🎯 Key Improvements

1. **Modular Architecture** - Separate concerns into individual modules
2. **Professional UI** - Beautiful modal with tabs, switches, color picker
3. **esbuild** - Modern bundler for ES6 modules
4. **Persistent Settings** - localStorage configuration
5. **Proper Cleanup** - Modal and event listeners properly destroyed
6. **Real UI** - No more console-only debugging, everything in a styled modal
7. **Toggle Switches** - Clean UI for enabling/disabling features
8. **Customizable** - Color picker for underline color

### 🚀 Getting Started

**Step 1: Install dependencies**

```bash
npm install
```

**Step 2: Build the project**

```bash
npm run build           # One-time build
npm run dev            # Watch mode for development
npm run minify         # Production-optimized build
```

**Step 3: Include in SugarCube story**

```html
<script src="dist/debugger.js"></script>
```

**Step 4: Use it!**

- Press Ctrl+D to open the debugger modal
- Toggle features in the Settings tab
- View conditions, variables, and links in real-time

### 🎛️ Features

**Debug Tab**

- 🔀 **Conditions** - All if/elseif/else blocks with color coding
- 📦 **Variables** - Story ($) and temporary (\_) variables
- 🔗 **Links** - All clickable elements and destinations

**Settings Tab**

- Toggle link underlines
- Toggle each feature on/off
- Custom underline color picker

**Keyboard Shortcuts**

- Ctrl+D - Toggle
- Esc - Close
- 🐛 button - Click to toggle

### 🧹 Proper Teardown

When you close the modal:

- ✅ Modal DOM is removed
- ✅ All event listeners are unbound
- ✅ Link underlines are removed
- ✅ Click handlers are detached
- ✅ Settings are preserved in localStorage

### 📝 Code Examples

**Toggle from code:**

```javascript
window.sugarcubeDebugger.toggle();
```

**Open the debugger:**

```javascript
window.sugarcubeDebugger.open();
```

**Get current settings:**

```javascript
window.sugarcubeDebugger.modal; // Modal instance
window.sugarcubeDebugger.config; // Config manager
```

### 📚 Files to Review

- **[README.md](README.md)** - Complete documentation
- **[SETUP.html](SETUP.html)** - Setup and integration guide
- **src/main.js** - Main debugger controller
- **src/config.js** - How settings are managed
- **src/modal.js** - Modal lifecycle management
- **src/renderer.js** - How debug info is formatted

---

**Ready to use!** Run `npm run build` and add the script to your SugarCube story.
