# Changelog

## [1.1.0] - 2026-02-05

### Added

- **Visual Edit tab** — New structured UI for managing color tokens
  - Editable group name inputs that sync to all tokens in the group
  - Color rows with name and hex value inputs
  - Drag handles for reordering colors within groups (visible on hover)
  - Empty color slot at end of each group for adding new colors
  - "+Group" button with sticky footer position
  - Empty state message: "Create new group or paste raw tokens"
- **Raw tab** — Previous Edit tab renamed to Raw for direct CSS editing
- **New components:**
  - `TextInput` — Reusable text input with focus states and icon support
  - `NumericInput` — Specialized hex input with "#" prefix label
  - `DragHandle` — Three-line drag icon for reordering
  - `EditableColorRow` — Single color token row with inputs
  - `EditableGroupSection` — Color group with editable name and color list
  - `ColorGroupsEditor` — Main container for Edit view with drag-drop logic

### Changed

- Tab navigation now supports 3 views: Edit, Raw, Preview
- Store extended with editable group management methods
- Data flow: Edit changes sync to raw tokens automatically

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
