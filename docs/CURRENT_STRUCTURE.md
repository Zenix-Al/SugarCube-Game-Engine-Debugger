# Project Files Summary

## 📁 Complete Project Structure

```
SugarCubeDebugger/
│
├── 📄 package.json              ← esbuild configuration
├── 📄 .gitignore                ← Git ignore rules
│
├── 📚 Documentation
│   ├── README.md                ← Full feature documentation
│   ├── QUICKSTART.md            ← Quick setup guide
│   ├── SETUP.html               ← HTML setup instructions
│   ├── DEVELOPMENT.md           ← Developer guide
│   └── CURRENT_STRUCTURE.md     ← This file
│
├── 📂 src/                      ← Source files
│   ├── main.js                  ← Entry point (SugarCubeDebugger class)
│   ├── config.js                ← Settings management
│   ├── modal.js                 ← Modal UI component
│   ├── renderer.js              ← Debug info rendering
│   ├── passageAnalyzer.js       ← Passage analysis logic
│   ├── styles.css               ← All UI styling
│   └── utils.js                 ← Helper utilities
│
├── 📂 dist/                     ← Built output (generated)
│   └── debugger.js              ← Built bundle (create with npm run build)
│
└── 📄 example.twee              ← Example Twee story
```

## 📦 What Gets Built

When you run `npm run build`, esbuild:

- ✅ Bundles all ES6 modules together
- ✅ Includes CSS as a string (injects on init)
- ✅ Creates `dist/debugger.js` (~15-20KB unminified)
- ✅ Single file ready to include in SugarCube

## 🚀 Quick Build Commands

```bash
npm install              # Install esbuild
npm run build            # Build once
npm run dev              # Watch and rebuild
npm run minify           # Production-optimized build
```

## 📋 File Descriptions

### Package Management

- **package.json** - Project metadata and build scripts

### Documentation Files

| File                 | Purpose                                                |
| -------------------- | ------------------------------------------------------ |
| README.md            | Complete feature guide, API reference, troubleshooting |
| QUICKSTART.md        | Fast setup instructions (read this first!)             |
| SETUP.html           | HTML version of setup guide for browsers               |
| DEVELOPMENT.md       | Architecture, extending the debugger, contributing     |
| CURRENT_STRUCTURE.md | This file - project overview                           |

### Source Files

| File               | Lines | Responsibility                       |
| ------------------ | ----- | ------------------------------------ |
| main.js            | ~135  | SugarCubeDebugger orchestrator class |
| config.js          | ~50   | Settings and localStorage management |
| modal.js           | ~130  | Modal DOM creation and lifecycle     |
| renderer.js        | ~170  | Format debug info to HTML            |
| passageAnalyzer.js | ~80   | Extract passage data                 |
| styles.css         | ~300  | All UI styling                       |
| utils.js           | ~50   | Helper functions                     |

### Configuration

- **.gitignore** - Ignore node_modules/, dist/, etc.

### Examples

- **example.twee** - Sample SugarCube story showing debugger usage

## 🎯 Key Features Implemented

✅ **UI Modal** - Beautiful dark-themed debug panel
✅ **Settings Panel** - Toggle switches for all features
✅ **Condition Display** - Color-coded if/elseif/else blocks
✅ **Variable Inspector** - Story and temporary variables
✅ **Link Analyzer** - Shows all links and destinations
✅ **Color Customization** - Color picker for underlines
✅ **Persistent Settings** - localStorage saves user preferences
✅ **Keyboard Shortcuts** - Ctrl+D to toggle, Esc to close
✅ **Toggle Button** - 🐛 button in bottom-right corner
✅ **Proper Cleanup** - Modal and events destroyed on close
✅ **Event Namespacing** - All events use `.sc-debugger` namespace
✅ **HTML Security** - HTML escaping prevents XSS attacks

## 📊 Code Statistics

- **Total Source Files**: 7 JavaScript/CSS files
- **Total Lines**: ~1000 LOC
- **Main Class**: SugarCubeDebugger (orchestrator)
- **Helper Classes**: DebuggerConfig, DebuggerModal, PassageAnalyzer, DebugRenderer
- **CSS Classes**: 40+ with `sc-debugger-` prefix
- **Event Listeners**: 10+ with proper cleanup

## 🔗 Integration

To use in SugarCube story:

1. **Build the project**

   ```bash
   npm run build
   ```

2. **Include in SugarCube HTML** (after jQuery and SugarCube)

   ```html
   <script src="path/to/dist/debugger.js"></script>
   ```

3. **Use it!**
   - Press Ctrl+D to open
   - Configure in Settings tab
   - Debug your story

## 🧪 Testing

Include the built script in a SugarCube test story to:

- ✓ Verify 🐛 button appears
- ✓ Test Ctrl+D keyboard shortcut
- ✓ Verify conditions display correctly
- ✓ Check variable values update
- ✓ Test setting toggles work
- ✓ Verify color picker changes colors
- ✓ Test Esc closes modal
- ✓ Verify cleanup (underlines removed)

## 📖 Getting Started

1. **First time setup**: Read [QUICKSTART.md](QUICKSTART.md)
2. **Full details**: Read [README.md](README.md)
3. **Setup help**: Open [SETUP.html](SETUP.html) in browser
4. **Development**: Read [DEVELOPMENT.md](DEVELOPMENT.md)
5. **Example code**: Check [example.twee](example.twee)

## 🔧 Development Workflow

```bash
# Clone and setup
git clone <repo>
cd SugarCubeDebugger
npm install

# Development
npm run dev           # Watch and rebuild on changes

# Testing
# Include dist/debugger.js in test SugarCube story
# Open story, press Ctrl+D

# Production
npm run minify        # Create optimized build
# Use dist/debugger.min.js
```

## 📝 Notes

- **jQuery required** - Debugger depends on jQuery (provided by SugarCube)
- **SugarCube 2.x required** - Uses SugarCube API and events
- **Modern browsers** - Uses CSS Grid, Flexbox, ES6 features
- **No external dependencies** - Esbuild is dev-only, zero runtime dependencies
- **Minimal footprint** - ~20KB unminified, ~5KB minified

## 🎓 Learning Paths

### For Users

1. Install and build
2. Include in story
3. Read README.md
4. Try debugging a passage

### For Developers

1. Read QUICKSTART.md
2. Study src/main.js (entry point)
3. Read DEVELOPMENT.md
4. Review individual modules
5. Make changes with `npm run dev`

### For Contributors

1. Understand the architecture (DEVELOPMENT.md)
2. Read the module descriptions
3. Follow naming conventions (`sc-debugger-` prefix)
4. Test thoroughly
5. Submit PR with explanation

---

**Created**: May 2026
**Version**: 1.0.0
**Status**: Production Ready ✨
