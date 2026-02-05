# Color Tokens

A Figma plugin to preview CSS color tokens and generate color cards from a selected template.

## Features

- **Parse CSS tokens** — Paste CSS custom properties in format `--color-{group}-{shade}: {value}`
- **Preview colors** — Colors are grouped by name (Red, Green, Blue, etc.) with expandable sections
- **Generate color cards** — Select any object as a template and generate cards for all tokens

## Usage

1. Open the plugin in Figma
2. **Edit tab**: Paste your CSS color tokens
3. **Preview tab**: See colors grouped by name
4. Select an object in Figma to use as a card template
5. Click "Generate color cards"

### Token Format

The plugin expects tokens in this format:

```css
--color-red-50: #fff3f1;
--color-red-100: #ffe3de;
--color-red-500: #fd3921;
--color-green-500: #4ac264;
--color-sky-500: #3e85ec;
```

### Template Card

The selected object will be cloned for each color. The plugin will:

- Fill any element named "color", "swatch", "fill", or "background" with the token color
- Update text nodes named "name", "title", or "label" with the token name
- Update text nodes named "value", "hex", or "color" with the hex value

## Development

### Prerequisites

- Node.js and npm installed

### Setup

```bash
cd color-tokens
npm install
```

### Build

```bash
# Build both plugin and UI
npm run build

# Watch mode for plugin code
npm run watch

# Watch mode for UI
npm run watch:ui
```

### Install in Figma

1. Open Figma Desktop App
2. **Plugins** → **Development** → **Import plugin from manifest**
3. Select `manifest.json` from this folder

## Architecture

```
color-tokens/
├── manifest.json         # Figma plugin manifest
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript config for plugin
├── build-ui.js           # UI build script (esbuild)
├── code.ts               # Plugin backend (Figma API)
├── code.js               # Compiled plugin code
├── ui.html               # Generated UI (inlined CSS + JS)
└── src/ui/
    ├── index.ts          # Entry point
    ├── App.ts            # Main app component
    ├── types.ts          # TypeScript interfaces
    ├── styles.css        # Styles
    ├── state/
    │   └── Store.ts      # State management (pub/sub)
    └── components/
        ├── Component.ts  # Base component class
        ├── Button.ts     # Button component
        ├── Tabs.ts       # Tab navigation
        ├── TokenEditor.ts # Textarea for tokens
        ├── ColorGroupComponent.ts # Color group with expansion
        ├── ColorCircle.ts # Individual color preview
        ├── Message.ts    # Error/success messages
        └── EmptyState.ts # Empty state placeholder
```

## Technical Approach

- **No runtime dependencies** — Pure TypeScript implementation
- **Type safety** — Full TypeScript coverage with interfaces
- **Component architecture** — Class-based components with lifecycle hooks
- **State management** — Centralized store with pub/sub pattern
- **~100 lines per component** — Maintainable, focused modules

## License

MIT
