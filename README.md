# Color Tokens

Figma plugin to preview CSS color tokens and generate color cards.

## Features

- Parse CSS tokens (`--color-{group}-{shade}: {value}`)
- **Visual color editor** with drag-and-drop reordering
- Preview colors grouped by name with collapsible sections
- Generate color cards from a template component
- Click color circle to fill selected card
- Auto contrast text (black on light, white on dark)
- Grouped auto-layout output with zero gaps

## Usage

1. **Edit tab** — Visual editor for managing color groups and tokens
   - Editable group names and color values
   - Drag-and-drop to reorder colors within groups
   - Add new groups with "+Group" button
   - Empty slots at end of each group for adding colors
2. **Raw tab** — Direct CSS token editing in textarea
3. **Preview tab** — View grouped colors, click to fill selected card
4. Select a template component with `ColorName` and `ColorHex` text layers
5. Click "Generate color cards"

### Token Format

```css
--color-red-500: #fd3921;
--color-green-500: #4ac264;
--color-sky-500: #3e85ec;
```

### Template Requirements

| Layer Name | Type | Purpose |
|------------|------|---------|
| `ColorName` | Text | Token name (e.g., "red-500") |
| `ColorHex` | Text | Hex value (e.g., "#FD3921") |
| `ColorBg` | Shape | Color fill (optional) |

## Development

```bash
npm install
npm run build        # Build plugin + UI
npm run watch        # Watch plugin code
npm run watch:ui     # Watch UI code
```

**Install in Figma:** Plugins → Development → Import plugin from manifest

## Architecture

```
color-tokens/
├── code.ts                 # Plugin backend (Figma API)
├── src/ui/
│   ├── App.ts              # Main app
│   ├── state/Store.ts      # State management
│   └── components/
│       ├── TextInput.ts    # Reusable text input
│       ├── NumericInput.ts # Hex input with prefix
│       ├── EditableColorRow.ts      # Single color row
│       ├── EditableGroupSection.ts  # Color group section
│       ├── ColorGroupsEditor.ts     # Edit tab container
│       └── ...             # Other UI components
└── mds/CHANGELOG.md        # Version history
```

## License

MIT
