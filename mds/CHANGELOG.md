# Changelog

## [1.0.0] - 2026-02-05

### Features

- **Parse CSS tokens** — Supports `--color-{group}-{shade}: {value}` format with 3 and 6 character hex codes
- **Preview page** — Colors grouped by name with collapsible sections (triangle icons for expand/collapse)
- **Edit page** — Textarea for pasting and editing CSS color tokens
- **Generate color cards** — Batch generate cards from a selected template component
- **Click-to-fill** — Click any color circle to fill the currently selected card
- **Auto contrast text** — Text color automatically switches to black/white based on background luminance
- **Grouped auto-layout** — Generated cards organized by color group with zero gaps
- **Template validation** — Validates that selected component has required `ColorName` and `ColorHex` text layers
- **Persistent storage** — Tokens saved to Figma client storage
- **Auto-dismiss messages** — Success notifications disappear after 2 seconds

### Template Requirements

Color card template must include:
- `ColorName` — Text layer for token name (e.g., "red-500")
- `ColorHex` — Text layer for hex value (e.g., "#FD3921")
- `ColorBg` or `Background` — Shape layer for color fill (optional, falls back to root)

### Technical

- Pure TypeScript, no runtime dependencies
- Component-based architecture with lifecycle hooks
- Centralized state management with pub/sub pattern
- esbuild for UI bundling
