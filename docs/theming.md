# Theming and customization

Remake UI components never hard-code brand colours. All visual styling is driven by semantic CSS custom properties, so consumers can define their own theme without editing component source.

## Supported contract

- Wrap the application (or any interactive subtree) in `.rm-theme`.
- Set `data-theme="light"` for the light palette; dark is the default. `system` mode is resolved by the host, for example by switching the attribute with `prefers-color-scheme`.
- Override semantic tokens on the `.rm-theme` element, a nested `.rm-theme` scope, or any ancestor wrapper. Components inherit and consume the tokens directly.
- Put `.rm-theme` on `html` or `body` when components render UI in the top layer or `Teleport` it to `body` (for example the optional devtools inspector, tooltips and dialogs). ComboBox, SearchSelect and MenuList copy computed custom properties to their teleported lists, and `vSpotlight` copies the focus ring, but a root theme keeps every overlay consistent.
- Optional interaction motion is opt-in separately through `componentMotionKey` / `provideComponentMotion`; `data-motion="none"` and `prefers-reduced-motion` disable transition durations.

Minimal custom theme:

```vue
<script setup>
import { Button, Card, Switch } from '@remakelive/ui';
import '@remakelive/ui/styles.css';
</script>

<template>
  <div class="rm-theme brand-theme" data-theme="light">
    <Card>
      <template #header>Brand theme</template>
      <Switch v-model="enabled">Enable notifications</Switch>
      <Button variant="primary">Save</Button>
    </Card>
  </div>
</template>

<style>
.brand-theme {
  --color-accent: #0f766e;
  --color-accent-hover: #0d9488;
  --color-accent-active: #115e59;
  --color-bg-selected: #0f766e;
  --color-bg-selected-hover: #0d9488;
  --color-border-selected: #0f766e;
  --color-border-focus: #0f766e;
  --color-text-accent: #0f766e;
  --color-text-on-accent: #ffffff;
  --color-text-on-selection: #ffffff;
  --color-bg-panel: #fff8f0;
  --color-bg-field: #fffdf9;
  --color-bg-control: #fffdf9;
  --color-border: #d7c8b4;
  --radius-sm: 8px;
  --radius-md: 12px;
  --control-height-md: 38px;
  --font-family: Georgia, serif;
}
</style>
```

Component-scoped overrides work the same way. For example, a promoted section can change only its own accent or controls:

```css
.promo {
  --color-accent: #c2410c;
  --color-accent-hover: #ea580c;
  --color-accent-active: #9a3412;
  --color-bg-selected: #c2410c;
  --color-border-selected: #c2410c;
  --color-border-focus: #c2410c;
  --color-text-accent: #c2410c;
  --color-text-on-accent: #ffffff;
  --color-text-on-selection: #ffffff;
  --radius-md: 16px;
}
```

```vue
<div class="rm-theme promo">
  <Button variant="primary">Google Play</Button>
</div>
```

## Semantic token groups

All tokens live in `packages/tokens/tokens.css` and are re-exported by `@remakelive/ui/tokens.css` (included in `@remakelive/ui/styles.css`).

| Group | Tokens | Notes |
| --- | --- | --- |
| Accent and primary actions | `--color-accent`, `--color-accent-hover`, `--color-accent-active`, `--color-text-accent`, `--color-text-on-accent` | Primary buttons, active indicators, links, progress, checked controls and focus borders. |
| Selection and focus | `--color-bg-selected`, `--color-bg-selected-hover`, `--color-border-selected`, `--color-text-on-selection`, `--color-border-focus`, `--focus-ring` | Selected rows/items/chips, pressed controls, keyboard focus rings and selected text. |
| Profile selection | `--color-profile-active-bg`, `--color-profile-active-border`, `--color-profile-active-bar`, `--color-profile-active-muted` | Derived from the accent by the appearance generator; override for a dedicated profile-picker palette. |
| Surfaces | `--color-bg-app`, `--color-bg-panel`, `--color-bg-panel-header`, `--color-bg-raised`, `--color-bg-card`, `--color-bg-control`, `--color-bg-control-hover`, `--color-bg-control-active`, `--color-bg-field`, `--color-bg-overlay`, `--color-bg-hover`, `--color-bg-selected`, `--color-bg-selected-hover` | Surfaces and their hover/active/overlay variants. |
| Borders | `--color-border`, `--color-border-strong`, `--color-border-subtle`, `--color-border-selected`, `--color-border-focus` | `--border-width` controls stroke width. |
| Text | `--color-text`, `--color-text-muted`, `--color-text-subtle`, `--color-text-disabled`, `--color-text-on-accent`, `--color-text-on-selection`, `--color-text-on-danger`, `--color-text-accent` | Keep muted/subtle readable against the surface tokens (contrast is covered by tests). |
| Status (preserved) | `--color-danger`, `--color-danger-hover`, `--color-warning`, `--color-success`, `--color-text-danger`, `--color-text-warning`, `--color-text-success` | Independent from the accent; keep their semantic colours for errors, warnings and success. |
| Scrims and shadows | `--color-scrim`, `--color-scrim-strong`, `--color-shadow`, `--shadow-popup` | Dialog/Drawer/CommandPalette backdrops, spotlight, shared-navigation lift and floating panels. |
| Control finish | `--button-highlight`, `--button-depth`, `--button-depth-active`, `--button-side`, `--button-drop` | Optional tactile button depth generated by the appearance panel; flat themes omit it. |
| Data colours | `--color-chart-1`…`--color-chart-5`, `--color-chart-grid`, `--color-meter-low/mid/high`, `--color-rank-2`, `--color-rank-3` | Charts, meters and ranking accents. |
| JSON / diff | `--color-json-bg`, `--color-json-key/string/number/boolean/null/punct/gutter`, `--color-diff-added-bg/removed-bg/added-word/removed-word` | Optional override for code and change-review palettes. |
| Typography / density | `--font-family`, `--font-family-mono`, `--font-size-xs/sm/md/lg`, `--font-weight-regular/semibold`, `--line-height-tight/normal`, `--space-1`…`--space-7`, `--control-height-sm/md/lg/touch`, `--chrome-height`, `--control-padding-x`, `--icon-size`, `--radius-sm/md/lg`, `--border-width`, `--focus-ring` | Shared sizing, spacing and radius contract. |
| Motion and layers | `--duration-fast/normal/slow/loop/pulse`, `--ease-out`, `--ease-in`, `--motion-shift`, `--z-floating/dropdown/popover/tooltip/dialog` | Durations respect reduced motion; layers stay stable. |

Charts, tutorials and avatars accept optional consumer colour data (`color` props or category colours). When omitted they consume the theme tokens above; the gallery examples use token references instead of literal hex values.

## Status colours and accessibility

- Overriding accent or surface tokens must not change the status tokens. Errors, warnings and success states keep `--color-danger*`, `--color-warning`, `--color-success` and their text variants.
- Focus indicators use `--color-border-focus` / `--focus-ring`; keep `--color-border-focus` readable against the panel background.
- The gallery appearance generator derives `--color-text-accent`, `--color-text-on-accent`, `--color-text-on-selection`, hover/active accent tones and surface text ramps with WCAG contrast targets; unit tests check these combinations for dark/light themes and light/dark accents.
- `--color-text-disabled` is intentionally lower contrast; `--color-text-muted` and `--color-text-subtle` target at least 4.5:1 in generated panel themes.

## Appearance generator and exports (gallery)

The gallery's **Appearance** panel is a playground for this token contract. Its built-in presets include RemakeLive Studio dark/light, default, light, compact, dark emerald, warm light, and high contrast; it also accepts custom accent colours, surfaces, borders, typography, radius/density, shadow, finish and motion settings. Presets can be saved locally and imported/exported as JSON or CSS.

The CSS export format is a comment header followed by token declarations:

```css
/* remake-theme:{"theme":"light","settings":{...}} */
--color-accent: #10b981;
--color-accent-hover: #26bb8d;
...
```

Copy those declarations into your own `.rm-theme` scope (or use the JSON export in the gallery). The gallery serialization is a convenience for exploring themes; the public customization API is the CSS custom-property contract above.

The generator in `packages/themes/index.ts` derives secondary states from the chosen values:

- Custom accents update `--color-accent*`, `--color-bg-selected*`, `--color-border-selected`, `--color-border-focus`, `--color-text-accent`, `--color-text-on-accent`, `--color-text-on-selection` and `--color-profile-active-*`; the profile metadata foreground is derived against its active background.
- Any customized surface seeds a coherent app/panel/card/control scale when the other surfaces are automatic, keeping their shared text ramp readable.
- Explicit surface combinations that cannot share a readable foreground are rejected instead of producing inaccessible card/panel combinations.
- Card and control surfaces update their raised/overlay and distinct hover/active tokens.
- Custom border colour/opacity also derives `--color-border-strong` and `--color-border-subtle`; default settings keep the base palette.
- The RemakeLive Studio presets use the `brand` font option (Public Sans, bundled by the gallery), crimson brand accent, site-inspired surfaces and tactile button depth; the finish setting emits `--button-*` tokens only when tactile depth is enabled.

## Coverage and exceptions

See [theme-audit.md](theme-audit.md) for the full component coverage matrix, intentional exceptions and automated checks.

## Gallery screenshots

| Dark · RemakeLive Studio | Light · RemakeLive Studio |
| --- | --- |
| ![Gallery dark RemakeLive Studio](screenshots/gallery-dark-tiktools.png) | ![Gallery light RemakeLive Studio](screenshots/gallery-light-tiktools.png) |
| **Dark · default accent** | **Dark · emerald accent** |
| ![Gallery dark default](screenshots/gallery-dark-default.png) | ![Gallery dark emerald](screenshots/gallery-dark-emerald.png) |
| **Light · violet accent** | **Light · amber accent** |
| ![Gallery light violet](screenshots/gallery-light-violet.png) | ![Gallery light amber](screenshots/gallery-light-amber.png) |

`tests/theme-browser.mjs` verifies accent-driven hover, active, focus, selected, checked, disabled and status states in Chromium.
