# QuickPrompt for ChatGPT

⚡ Save and instantly insert your favorite prompts into ChatGPT.

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Manifest](https://img.shields.io/badge/Manifest-V3-green)

## Features

- **🚀 One-Click Insert** - Insert saved prompts directly into ChatGPT
- **📊 Usage Analytics** - Smart sorting by most-used prompts
- **⚡ Embedded Panel** - Access prompts without leaving ChatGPT
- **⌨️ Keyboard Shortcuts** - Power user friendly
- **🌍 Bilingual** - English & Japanese support
- **🌙 Dark Mode** - Matches your system preference

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Alt+P` | Open popup |
| `Alt+O` | Toggle panel (on ChatGPT) |
| `Alt+I` | Save selected text as prompt |
| `↑ / ↓` | Navigate prompts |
| `Enter` | Insert selected prompt |
| `Ctrl+1-9` | Quick insert top 9 prompts |
| `Escape` | Close panel/popup |

## Installation

### From Chrome Web Store
*(Coming soon)*

### Developer Mode
1. Clone this repository
2. Open `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the project folder

## Development

```bash
# No build step required - vanilla JavaScript
# Just load the extension in developer mode
```

## Project Structure

```
├── manifest.json           # Extension manifest
├── src/
│   ├── popup/             # Popup UI
│   ├── content/           # ChatGPT integration
│   ├── background/        # Service worker
│   └── utils/             # Shared utilities
├── _locales/              # Translations
└── icons/                 # Extension icons
```

## Privacy

- All data stored locally
- No external servers
- No analytics or tracking

## License

MIT
