# CLAUDE.md - Color Tokens Plugin Context

## Overview

Figma plugin that parses CSS color tokens, previews them grouped by color family, and generates color cards from a template component.

## Quick Commands

```bash
npm install          # Install dependencies
npm run build        # Build plugin + UI (run after any code change)
npm run watch        # Watch plugin backend (code.ts)
npm run watch:ui     # Watch UI (src/ui/)
```

## Architecture

```
color-tokens/
├── code.ts              # Figma plugin backend (runs in Figma sandbox)
├── src/ui/              # UI code (runs in iframe)
│   ├── App.ts           # Main orchestrator, handles messages
│   ├── types.ts         # All TypeScript interfaces
│   ├── styles.css       # All styles
│   ├── state/Store.ts   # Centralized state with pub/sub
│   └── components/      # UI components extending Component base class
├── build-ui.js          # esbuild bundler for UI
├── manifest.json        # Figma plugin manifest
└── mds/CHANGELOG.md     # Version history
```

## Key Patterns

### Plugin Communication
- **UI → Plugin**: `parent.postMessage({ pluginMessage: msg }, '*')`
- **Plugin → UI**: `figma.ui.postMessage({ type: '...', ... })`
- Messages defined in `src/ui/types.ts`

### Component Pattern
All UI components extend `Component<Props>` base class:
```typescript
class MyComponent extends Component<MyProps> {
  protected render(): HTMLElement { /* return DOM */ }
  protected onMount(): void { /* lifecycle */ }
  protected onUnmount(): void { /* cleanup */ }
}
```

### State Management
Singleton store in `src/ui/state/Store.ts`:
```typescript
store.setState({ key: value });
store.subscribe((state) => { /* react to changes */ });
```

## Token Format

Plugin parses CSS custom properties:
```css
--color-{group}-{shade}: {hex};
--color-red-500: #fd3921;
--color-sky-100: #ddeafa;
```

Supports 3-char (`#f00`) and 6-char (`#ff0000`) hex codes.

## Template Card Requirements

Selected component must have these text layers:
- `ColorName` - receives token name (e.g., "red-500")
- `ColorHex` - receives hex value (e.g., "#FD3921")

Optional shape layer for color fill:
- `ColorBg`, `Background`, `Swatch`, or falls back to root node

## Key Functions in code.ts

| Function | Purpose |
|----------|---------|
| `hexToRgb()` | Parse hex to RGB (handles 3 & 6 char) |
| `getLuminance()` | WCAG luminance calculation |
| `getContrastTextColor()` | Returns black/white based on bg |
| `isValidColorCardTemplate()` | Validates template has required layers |
| `generateColorCards()` | Batch generate from all tokens |
| `fillSelectedCard()` | Fill single card from clicked color |
| `updateTextNodes()` | Update text content + color |
| `findColorElement()` | Find shape to fill (skips text) |

## Common Tasks

### Add new message type
1. Add interface in `src/ui/types.ts`
2. Send from UI: `this.sendMessage({ type: 'new-type', ... })`
3. Handle in `code.ts` switch statement

### Add new component
1. Create `src/ui/components/NewComponent.ts`
2. Extend `Component<NewComponentProps>`
3. Implement `render()` method
4. Mount: `new NewComponent(props).mount(parentElement)`

### Add new state field
1. Add to `AppState` interface in `types.ts`
2. Add initial value in `Store.ts` constructor
3. Optionally add convenience method in Store class

## Build Output

- `code.js` - Compiled plugin backend
- `ui.html` - Self-contained UI (inlined CSS + JS)
- `dist/ui.js` - Intermediate bundled UI JS

## Gotchas

- Always rebuild (`npm run build`) after changes before testing in Figma
- Text node font must be loaded before modifying: `figma.loadFontAsync()`
- Plugin sandbox can't access network; UI iframe can
- Generated frames use auto-layout with zero gaps for compact output
