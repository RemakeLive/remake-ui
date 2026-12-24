# Theme coverage audit

This audit covers every public component family and the gallery/labs that exercise them. Components consume semantic tokens listed in [theming.md](theming.md); literal colours and undefined global tokens are rejected by `tests/theme-coverage.test.ts`.

## Component coverage matrix

| Family | Public components / styles | Theme path | Verification |
| --- | --- | --- | --- |
| Base entries | `Button`, `Alert`, `Card`, `EmptyState`, `Notification`, `JsonEditor`, `SearchInput`, `NavigationList` (`recipes.css`, `components.css`, `json-editor.css`) | Surfaces, accent hover/active/selected, text ramp, focus ring, status tones, scrims, shadows | Unit render tests, `theme.test.ts`, browser states |
| Fields | `TextField`, `TextArea`, `Checkbox`, `Radio`, `Switch`, `Slider`, `ComboBox` (`src/fields/*`, `fields.css`) | `--color-accent`, selected/focus tokens, control hover/active, disabled text, custom control surfaces | `theme-coverage.test.ts`, browser checked/slider checks |
| Primitives | `CollectionToolbar`, `ColorField`, `CompactSelect`, `DateField`, `DateRange`, `EditorWorkspace`, `FormGrid`, `FormRow`, `GroupBox`, `List`, `SettingsRow`, `Splitter`, `Toolbar`, `Section` + primitives CSS | Surfaces, borders, selected hover, focus, accent lines, `CompactSelect` token-first fallbacks | Render tests, coverage scan, browser selection checks |
| Overlays & navigation | `Popover`, `Dropdown`, `Drawer`, `CommandPalette`, `ContextMenu`, `TreeView`, `Pagination`, `Breadcrumb`, `Disclosure`, `Accordion`, `Tabs`, `Segmented`, `MenuList`, `Menu`, `MenuBar`, `IconSelect`, `SearchSelect` | Overlay/panel surfaces, selected/hover, focus ring, scrims, teleported popup tokens | Render tests, browser ComboBox popup check, scrim scan |
| Data & records | `DataTable`, `VirtualList`, `PropertyGrid`, `ColorPicker`, `Avatar`/`AvatarGroup`, `Kbd`, `CopyButton`, `Badge`, `Progress`, `Skeleton`, `Spinner`, `ToastProvider`, `FormField`, `InputGroup`, `PasswordInput`, `NumberInput`, `AdaptiveSegmented`, `CatalogRow`, `TaskProgress`, `EntityList`, `EditorActions`, `RankList`, `MetricGroup`, `AdaptiveDataTable`, `DataFilterBar`, `DateRangePresets`, `ActivityFeed`, `EventCard`, `InspectorPanel`, `ProfileHeader`, `StatusBar`, `ConnectionStatus`, `WorkspaceLayout`, `WorkspaceNavigation` | Selected/focus/hover tokens, surfaces, scrim, status colours, chart/rank tokens, profile selection tokens | Render tests, `theme-coverage.test.ts`, browser table/segmented/selection checks |
| Advanced UI | `src/advanced/ui/**`: dialogs, menus, tabs, segmented, search select, schema form, JSON, code, log, review, settings, renderer, feedback, floating panel, command/spotlight | Semantic accent/selection/focus/disabled tokens, panel header/overlay, scrims, borders, dark/light parity | Render tests, `theme-coverage.test.ts`, browser checks |
| Charts | `DailyChart`, `SlotChart`, `MetricStrip`, `ChartHoverTooltip` (`src/charts/*`) | Chart tokens, text/status tokens, overlay surface; optional consumer `color` data | Chart tests, coverage scan |
| Tutorials | `TutorialGallery`, `TutorialCard`, `TutorialDetail`, `TutorialSteps`, `TutorialPreview`, `TutorialFrame` | Surface/text/focus/accent tokens; gallery categories use chart tokens | Tutorial tests, coverage scan |
| Adaptive header | `AdaptiveHeader` (`packages/adaptive-header`) | Shared tokens + `--header-min` local sizing; no literal colours | Render tests, coverage scan |
| Icons | `packages/icons/**` | `currentColor` only | Coverage scan |
| Gallery, labs & devtools | `demo/**`, `builder`, `motion`, `headers`, `screens`, `tutorials`, `DesignHost`/`packages/devtools` | Root `.rm-theme` mirroring, demo aliases to tokens, tokenized shadows/scrims, devtools panel tokens; shadow utilities use `--shadow-popup` | `theme-browser.mjs`, `theme-coverage.test.ts` |

## Intentional exceptions

- `Landscape.vue` defines fixed artistic palettes for its `mountain`, `sunset` and `forest` scenes (including its highlight overlay). These are artwork data, not theme surfaces; consumers can choose a palette per instance.
- `ColorPicker.vue`, `ColorField.vue` and `SchemaFieldControl.vue` contain `#000000` / `#123456` defaults or validation example values for the value of a colour input. They are form data defaults/examples, not rendered theme colours.
- Demo data (accent swatches, preset definitions, sample colour picker values, `remake.svg`) contains literal colours because those values are the data being edited or brand assets.
- `Charts`, `MetricStrip` and `TutorialCard` accept an optional consumer `color`. When supplied, that colour is data and can override the theme token intentionally; gallery examples use token references.
- `ScreenLab` and tutorial iframes load an external TikTools demo and forward only `theme=light|dark`; their internal colours are owned by the embedded application.
- `packages/devtools/devtools.css` is a compiled Tailwind utility/reset file whose unused ring/shadow default variables still contain Tailwind defaults. Devtools components use host tokens for all visible surfaces and now consume `--shadow-popup` for panel shadows.

## Automated regression coverage

- `tests/theme.test.ts`: accent derivation across dark/light themes and a representative accent set (`#6d8cf0`, `#7c3aed`, `#eab308`, `#10b981`, `#e45565`, `#c2410c`, black, white), contrast checks, surface/control/border derivations, status-colour independence and legacy CSS import compatibility.
- `tests/theme-coverage.test.ts`: dark/light token parity, required semantic tokens, undefined global token scan, literal-colour allowlist scan and public stylesheet reachability.
- `tests/theme-browser.mjs`: Playwright checks for representative appearances and component interactions, plus screenshots:
  - `docs/screenshots/gallery-dark-default.png`
  - `docs/screenshots/gallery-dark-emerald.png`
  - `docs/screenshots/gallery-light-violet.png`
  - `docs/screenshots/gallery-light-amber.png`

Run locally:

```sh
bun test tests
bun run build
bun run build:demo
# with the gallery running on port 4187 and Playwright available:
THEME_URL=http://127.0.0.1:4187/ THEME_MEDIA=docs/screenshots node tests/theme-browser.mjs
```
