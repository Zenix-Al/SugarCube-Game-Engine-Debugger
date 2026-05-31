# SugarCube Debugger

A comprehensive, modular debug panel for SugarCube interactive fiction games with real-time variable inspection, condition visualization, and full UI configuration.

## Features

✨ **Features**

- 🎨 **Beautiful Modal UI** - Modern dark-themed debug panel with smooth animations
- 🔀 **Condition Visualization** - Display all `<<if>>`, `<<elseif>>`, `<<else>>` conditions
- 📦 **Variable Inspector** - View story variables ($) and temporary variables (\_) in real-time
- 🔗 **Link Analyzer** - See all links, buttons, and their destinations with macro detection
- 🎛️ **Configuration Panel** - Toggle features on/off, customize underline colors
- ⌨️ **Keyboard Shortcuts** - Ctrl+D to toggle, Esc to close
- 🎯 **Link Underlines** - Optional visual highlighting of all clickable elements
- 💾 **Persistent Settings** - Settings saved to localStorage
- 🧹 **Proper Cleanup** - Full teardown of modal and event listeners

## Installation

### Option 1: Direct Script Include

Add to your SugarCube HTML file (after jQuery and SugarCube are loaded):

```html
<script src="dist/debugger.js"></script>
```

### Option 2: Build from Source

```bash
# Install dependencies
npm install

# Build for development (with watch mode)
npm run dev

# Build for production (minified)
npm run minify
```

The built file will be at `dist/debugger.js`.

## Usage

### Activation

The debugger activates when the story starts. You'll see a 🐛 button in the bottom-right corner.

**Keyboard Shortcuts:**

- **Ctrl+D** (or Cmd+D on Mac) - Toggle debugger panel
- **Esc** - Close debugger panel
- **Click the 🐛 button** - Toggle debugger

### Debug Panel Tabs

#### Debug Info Tab

- **🔀 Logic Conditions** - All if/elseif/else blocks in the current passage
- **📦 Variables** - Story and temporary variables with types and values
- **🔗 Links & Buttons** - All clickable elements and their destinations

#### Settings Tab

- **Show Link Underlines** - Toggle visual highlighting of links
- **Show Conditions** - Display condition blocks
- **Show Variables** - Display variable values
- **Show Link Info** - Display link targets
- **Underline Color** - Customize underline color with color picker

## Project Structure

```
src/
├── main.js                 # Entry point, debugger class
├── config.js              # Configuration and settings management
├── passageAnalyzer.js     # Logic to analyze passages and variables
├── modal.js               # Modal UI component and management
├── renderer.js            # Renders debug info to HTML
├── styles.css             # All styling for the modal
└── utils.js               # Helper functions

dist/
└── debugger.js            # Built bundle (created by esbuild)

package.json               # Project dependencies and build scripts
```

## Architecture

### Modular Design

- **config.js** - Manages user settings and localStorage
- **passageAnalyzer.js** - Extracts and analyzes passage data
- **modal.js** - Manages modal DOM creation/destruction
- **renderer.js** - Formats and renders debug information
- **utils.js** - Shared utility functions
- **main.js** - Orchestrates all components

### Key Classes

**SugarCubeDebugger**

- Main controller class
- Manages initialization, modal lifecycle, event handling
- Coordinates between modal, config, and renderer

**DebuggerConfig**

- Singleton configuration management
- Persists settings to localStorage
- Provides getter/setter methods

**DebuggerModal**

- Creates/destroys modal DOM
- Manages tab switching
- Handles settings UI updates
- Proper cleanup on close

**PassageAnalyzer**

- Static methods for passage analysis
- Extracts conditions, variables, and links
- Parses condition types

**DebugRenderer**

- Converts data to HTML
- Color-codes different elements
- Escapes HTML to prevent XSS

## Configuration

Settings are automatically saved to localStorage under the key `sugarcubeDebugger`.

### Default Settings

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

## Event Handling

The debugger properly manages all event listeners:

- `.sc-debugger` namespace used for jQuery events
- All listeners unbound on modal close
- Underlines removed when modal closes
- Click handlers properly detached

## Global API

Access the debugger globally:

```javascript
// Access the debugger instance
window.sugarcubeDebugger;

// Methods
window.sugarcubeDebugger.toggle(); // Toggle modal
window.sugarcubeDebugger.open(); // Open modal
window.sugarcubeDebugger.destroy(); // Completely remove debugger
```

## Keyboard Shortcuts

| Shortcut        | Action          |
| --------------- | --------------- |
| Ctrl+D / Cmd+D  | Toggle debugger |
| Esc             | Close debugger  |
| Click 🐛 button | Toggle debugger |

## Browser Compatibility

- Requires jQuery
- Requires SugarCube 2.x
- Works in modern browsers (Chrome, Firefox, Safari, Edge)
- Uses CSS Grid and Flexbox

## Styling Notes

The debugger uses:

- CSS Grid for layout
- Flexbox for component arrangement
- CSS variables for consistent theming
- Transitions for smooth animations
- Custom scrollbar styling

All styles are scoped with `sc-debugger-` prefix to avoid conflicts.

## Development

### Watch Mode

```bash
npm run dev
```

Watches `src/` and rebuilds `dist/debugger.js` on changes.

### Minified Build

```bash
npm run minify
```

Creates optimized `dist/debugger.min.js` for production.

## License

MIT

## Contributing

Contributions welcome! Feel free to submit PRs for:

- New features
- Performance improvements
- Bug fixes
- Documentation
