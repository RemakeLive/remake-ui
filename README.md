# Remake UI

Remake UI is a Vue 3 component library extracted from TikTools. It provides accessible, themeable controls, layout primitives, overlays, feedback components and data displays. The gallery also includes a visual constructor for composing portable components.

## Install

Install the development prerelease from [GitHub Releases](https://github.com/RemakeLive/remake-ui/releases/tag/v0.1.0-dev.5).

```sh
npm install https://github.com/RemakeLive/remake-ui/releases/download/v0.1.0-dev.5/remakelive-ui-0.1.0-dev.5.tgz
```

Check the tarball’s SHA-256 against the digest on the release page. Vue `^3.5.0` is a peer dependency.

## Usage

Import the component stylesheet and wrap your interface in `.rm-theme`. Add `data-theme="light"` for the light palette; dark is the default.

```vue
<script setup>
import { ref } from 'vue';
import { Button, SearchInput, Card } from '@remakelive/ui';
import '@remakelive/ui/styles.css';

const query = ref('');
</script>

<template>
  <div class="rm-theme" data-theme="light">
    <Card>
      <template #header>Projects</template>
      <SearchInput v-model="query" label="Search projects" clear-label="Clear search" />
      <Button variant="primary">Create project</Button>
    </Card>
  </div>
</template>
```

The public package exports components such as `Button`, `Disclosure`, `Landscape`, `Dropdown`, `Drawer`, `DataTable`, and `ColorPicker`. Recipes and tokens can also be imported separately as `@remakelive/ui/recipes.css` and `@remakelive/ui/tokens.css`.

The `0.1.0-dev.1` library also exports `CollectionToolbar`, `ColorField`,
`CompactSelect`, `DateField`, `DateRange`, `EditorWorkspace`, `FormGrid`,
`FormRow`, `GroupBox`, `List`, `SettingsRow`, `Splitter`, `Toolbar`, and
`Section`. Their styles are included in `styles.css`, or can be imported as
`@remakelive/ui/primitives.css`; field styles are also available separately as
`@remakelive/ui/fields.css`. `EditorWorkspace` accepts `storageKey` and an
optional `storagePrefix` (default `remake.editor-workspace`) for saved widths.

```vue
<script setup>
import { ref } from 'vue';
import { DateRange } from '@remakelive/ui';
import '@remakelive/ui/styles.css';
const start = ref('');
const end = ref('');
</script>

<template>
  <div class="rm-theme">
    <DateRange v-model:start="start" v-model:end="end" from-label="Start" to-label="End" />
  </div>
</template>
```

## Gallery and constructor

Explore the [gallery](https://remakelive.github.io/remake-ui/) or open the [visual builder](https://remakelive.github.io/remake-ui/#/builder).

Open the builder in the gallery to edit the travel card or start with a blank canvas from project options. Insert blocks, rearrange them by drag and drop or with `Alt` + arrow keys in Layers, and edit the selected block or canvas. Preview mode enables interaction without editing controls. Save stores a design locally; an unsaved draft is retained while navigating within the current session. Export produces validated JSON or a Vue component with the current appearance tokens. Imported JSON cannot execute HTML.

The gallery's Appearance panel stores local theme preferences. Its component playground supports property edits, theme comparison, code generation, event inspection and an advisory accessibility check.

Run `bun install` and `bun run dev` to explore the gallery locally. No TikTools checkout is required. The [private compatibility kit](demo/catalog-kit/README.md) and original advanced components were adapted from MIT-licensed TikTools commit `0d1634de59212e3a715e7bf0c47fe03a68d91277`. Additional form, review, editor, feedback and chart components are adapted from [TikTools-app](https://github.com/RemakeLive/TikTools-app/tree/remake/src/web). The demo kit stays outside the public UI package.

To reproduce the GitHub Pages build, run:

```sh
bun run build:demo --base=/remake-ui/
```

The base path applies only to the Pages build, not the library or local development.

## Advanced components and icons

The source tree provides advanced, app-compatible components separately from
the root primitives. Import their styles explicitly:

```ts
import { Dialog, Tabs, SchemaForm } from '@remakelive/ui/advanced';
import { IconClose } from '@remakelive/ui/icons';
import '@remakelive/ui/styles.css';
import '@remakelive/ui/advanced.css';
```

Advanced components use English by default. The `englishMessages` export
from `@remakelive/ui/advanced` lists every translation key and placeholder. Hosts can provide `uiLocaleKey` with a reactive locale, translation and
number-formatting functions, and a localized-text resolver. `SchemaForm` accepts
an `openMediaPicker` callback. Hosts handle file selection and map application
specific schema hints and options to the generic `custom-search` field.
File-drop paste is scoped to the drop zone or its enclosing import dialog.

### Schema forms

`SchemaForm` edits an object through `v-model`. It displays missing defaults
without emitting an update on mount. Call `withSchemaDefaults` to include
defaults in the initial model. It preserves explicit values, clones structured
defaults and skips password and secret fields.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { SchemaForm, JsonView, withSchemaDefaults } from '@remakelive/ui/advanced'
import '@remakelive/ui/styles.css'
import '@remakelive/ui/advanced.css'

const schema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', title: 'Project', maxLength: 60 },
    enabled: { type: 'boolean', title: 'Enabled', default: true },
    limit: { type: 'integer', title: 'Limit', minimum: 1, default: 20 },
    settings: { type: 'object', title: 'Settings', default: { labels: [] } },
  },
}
const hints = {
  fields: { limit: { showIf: { key: 'enabled', equals: true } } },
  groups: [{ id: 'extra', label: 'Configuration', fields: ['settings'], advanced: true }],
}
const values = ref(withSchemaDefaults({ name: 'North' }, schema, hints))
const draftErrors = ref<Readonly<Record<string, string>>>({})
</script>

<template>
  <div class="rm-theme">
    <SchemaForm v-model="values" :schema="schema" :ui-hints="hints"
      :field-errors="values.name ? {} : { name: 'Enter a project name.' }"
      @draft-errors="draftErrors = $event" />
    <p v-if="Object.keys(draftErrors).length">The preview uses the last valid values.</p>
    <JsonView :value="values" switchable line-numbers />
  </div>
</template>
```

- The host handles validation and submission. `required` marks fields,
  `readOnly` disables edits and `fieldErrors` associates messages with their
  controls. Newly reported errors reveal the relevant advanced section.
- `showIf` accepts `equals`, `notEquals`, `hasPrefix` and `lacksPrefix` with a
  single value or a list. Hiding a field keeps its committed value.
- Numeric enums emit numbers. Arrays of strings use tags or checkbox groups.
  String dictionaries with `additionalProperties: { type: 'string' }` use
  key-value rows. Set `kind: 'keyvalue'` explicitly to request this editor for
  an untyped dictionary.
- Other objects and arrays use a JSON editor. The field retains incomplete
  drafts locally and emits only the expected data shape. Use `@draft-errors`
  to block saving while a draft has errors. A string with `format: 'json'`
  remains raw text.
- Drafts belong to the mounted form. When switching records, set `:key="record.id"`
  on `SchemaForm` and clear the host's draft errors with the record change.
  Changing the model alone cannot distinguish a new record with identical
  committed values from an update to the current record.
- Temporarily disabling the form preserves incomplete drafts. A media selection
  can still apply after the form is enabled again if the target field and its
  value stayed the same. A response received while disabled is ignored.
  Making a field read-only clears its draft and cancels any pending selection.

### JSON components

The root `JsonEditor` edits raw text. Its native attributes target the
textarea. It exposes `focus()`, `select()`, `selection()` and `setSelection()`.
The advanced `JsonEditor` also provides an object preview and emits
`@validation` with `{ value, error }`, including on mount. It checks
`maxChars` (200,000 by default) before parsing. In Edit mode, **Copy original text**
sends the draft to the Clipboard API. If a textarea fallback would change line
endings, the editor reports failure. For a valid object, switch to Preview and
choose **Copy formatted JSON** to copy a pretty-printed version. Both modes
emit `@copy` with the text copied successfully and leave the source unchanged.

Structured JSON inputs reject non-finite numbers, unsafe integers and fractions
that would silently round to an integer, including zero. Other decimals use
JavaScript number precision. Represent exact decimal amounts and large
identifiers as strings. `JsonView`
shows such source documents and malformed JSON as plain text. Passing
`source` preserves the original text when copying unless `sortKeys` is set.
In tree mode, use the arrow keys, Home and End to navigate branches.
The tree displays an ellipsis when counting hidden properties would require
running getters or custom serializers. Preview limits also bound the number
of property values inspected, including omitted properties. Copy still covers
the full document.

`JsonDiff` compares `before` and `after`. Set `switchable` to offer unified and
side-by-side layouts. `maxLines` and `maxChars` bound the displayed output of
both the viewer and the diff. A truncated diff cannot confirm equality.

### Settings, conditions and change review

See
[the gallery examples](demo/portable) for complete Vue components.

`SchemaSettingsEditor` keeps edits local until Save. It accepts the same field
options, hints and error messages as `SchemaForm`. Presets supply partial values.
Discard also clears incomplete JSON drafts. For an asynchronous save, pass
`:model-value` and `:saving`, listen for `save`, then replace the stored values
when persistence succeeds. Use a distinct Vue `key` when switching records.
The `preset` slot customizes preset content. The `actions` slot receives
`dirty`, `invalid` and `disabled` for additional controls.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { SchemaSettingsEditor, ChangeReview, type JsonObject } from '@remakelive/ui/advanced'
import '@remakelive/ui/styles.css'
import '@remakelive/ui/advanced.css'

const schema = { properties: { limit: { type: 'integer', minimum: 1, title: 'Daily limit' } } }
const saved = ref<JsonObject>({ limit: 10 })
const draft = ref(saved.value)
</script>

<template>
  <div class="rm-theme">
    <SchemaSettingsEditor v-model="saved" :schema="schema" @change="draft = $event" />
    <ChangeReview :initially-open="['limits']"
      :items="[{ id: 'limits', title: 'Limits', before: saved, after: draft }]" />
  </div>
</template>
```

`ChangeReview` compares fields or JSON. An omitted side represents a missing
record, while `null` is data. Control `mode` (`elements` or `code`), `layout`
(`unified` or `side-by-side`) and `showUnchanged` with named models. Field mode
treats arrays as single values. Both views default to 500 lines and 200,000
characters. A hidden item still contributes to totals. Use the `tools` slot’s
`hiddenCount` to explain filtered results. Remove any confidential fields
before passing records to a viewer.

`ConditionBuilder` edits a flat `ConditionRule[]` with a shared
`v-model:match-mode` of `and` or `or`. Configure fields, choices and operators
through `fields`. Numeric operands remain editable strings, lists use string
arrays and unary operators omit the value. The `validation` event reports
`{ valid, errors }` in row order. The application evaluates the rules.
Use the `value`, `actions` and `detail` slots for domain-specific content.
Pass `getRowKey` to preserve row identity when reordering conditions.
Set `showAdd` or `showMatchMode` to false to supply external controls.

### Declarative interfaces

Pass a `SchemaNode` to `<SchemaRenderer v-model="values" :schema="layout"
@action="handleAction" />`. The renderer accepts a closed set of nodes.

```ts
import type { SchemaNode } from '@remakelive/ui/advanced'

const layout: SchemaNode = {
  type: 'card', title: 'Notifications',
  children: [
    { type: 'checkbox', label: 'Enabled', bind: 'enabled' },
    { type: 'range', label: 'Daily limit', bind: 'limit', min: 1, max: 50,
      disabledWhen: { bind: 'enabled', values: [false] } },
    { type: 'button', label: 'Save', action: 'save', variant: 'primary' },
  ],
}
```

- Nest controls inside `stack` or `card`. Use `text`, `status`, `separator` and
  `list` for display, and `input`, `select`, `range`, `checkbox` or `form` for edits.
- Bindings are literal top-level keys. A form without `bind` edits the root object.
  A bound form edits an object at that key. Supply choices inline or reference
  an entry in the host's `options` map with `optionsFrom`. Provide
  `openMediaPicker` to handle file selection in embedded forms.
- Buttons emit `action(name, values)`. Handle recognized names in the host and
  pass pending names in `busyActions`. Invalid structured drafts disable actions.
  The host owns validation, permissions, navigation and persistence.
- `isRendererSchema` checks the view tree, with a maximum of 500 nodes and 24
  levels. Form properties and choice data have separate shapes. Apply any
  application-specific size limits to those inputs before rendering.

### Editors, records and feedback

| Export from `@remakelive/ui/advanced` | Usage |
| --- | --- |
| `CodeEditor` | Edit text with `v-model`, set `language` to `template`, `json` or `text` and supply an optional one-based `errorMark` with line, column and message. Pass `tokenize` for custom highlighting. Tokens must reproduce the entire source. Call `replaceSelection(text)` through a template ref to insert text with undo support. |
| `JsonRecordInspector` | Pass `records` containing a label, source and value. Navigate with `v-model:index` starting at zero, and handle `close`. |
| `LogViewer` | Pass `entries` oldest first. Filter by search, level or source. A page contains 100 entries by default. Copy and download include all matching entries and their enumerable fields. Handle `clear` when `clearable` is enabled. Customize the toolbar and rows with `controls`, `meta` and `details` slots. |
| `LanguageSwitcher` | Bind `v-model:locale`. Supply language tags in `locales`, optional display `names` and an optional `hrefFor` callback for real links. |
| `StatusAction` | Supply `label`, `actionLabel` and a status `tone`. Handle `click` to show details or run the action. |
| `SessionRecoveryDialog` | Control `v-model:open`, `state` (`expired` or `unavailable`) and `busy`. Handle `retry` and `pair` in the host. |
| `ProgressToast` | Pass `label` and a progress fraction from 0 to 1. Omit progress for an indeterminate task. Use `stateLabel` for a custom status. Handle `dismiss` to remove it. |
| `vSpotlight` | Import the directive and bind `v-spotlight="active"`. Escape or an outside click dismisses the highlight. Toggle the binding off and on to show it again. |

## Optional charts

The chart entry uses Vue and the base theme tokens. Each index in a series
corresponds to the same index in `labels`. Pass `null` for gaps and `previous`
for a comparison period. The application supplies ordered labels and can
aggregate long series before rendering.

```vue
<script setup lang="ts">
import { DailyChart, SlotChart, MetricStrip } from '@remakelive/ui/charts'
import '@remakelive/ui/styles.css'
import '@remakelive/ui/charts.css'

const labels = ['Mon', 'Tue', 'Wed']
const series = [{ label: 'Visits', values: [18, 32, 24], previous: [16, 22, 25] }]
</script>

<template>
  <div class="rm-theme">
    <MetricStrip :items="[{ label: 'Total visits', value: 74, previous: 63 }]" />
    <DailyChart label="Visits by day" :labels="labels" :series="series" />
    <SlotChart label="Visits by interval" :labels="labels" :series="series" />
  </div>
</template>
```

Both plots support pointer, touch and keyboard inspection. Arrow keys, Home
and End change the active point. Escape hides the tooltip. The `inspect` event
emits an index or `null`. `ChartHoverTooltip` is also exported for custom plots.
Use `locale`, `formatValue` and label props to localize the display.
`tickIndices` and `tickLabel` customize the axis independently of inspection
labels. Set `compact` on `MetricStrip` for a single column with floating previews.
An item’s `summary` and `delta` override the calculated values.

## Optional design inspector

The optional `@remakelive/ui/devtools` entry requires 0.1.0-dev.3 or a source
build. Load it lazily only in development; the host owns the development gate.
Provide `designAdapterKey` with the required components, a translation
function, reactive route and field lookup. Optionally provide `root` when the
host does not mount to `#app`. Register `useDesignProps` with `presentationKey`
before mounting the app so components created before the inspector expose
their fields:

```ts
import { createApp } from 'vue';
import { presentationKey } from '@remakelive/ui';
import App from './App.vue';

const app = createApp(App);
if (import.meta.env.DEV) {
  const { useDesignProps } = await import('@remakelive/ui/devtools');
  app.provide(presentationKey, useDesignProps);
}
app.mount('#app');
```

Keep the inspector UI lazy as well. For example, a host's root component can
create a development-only `defineAsyncComponent(() => import('./DesignHost.vue'))`;
`DesignHost.vue` provides the adapter and renders `DesignDevtools`. Neither the
inspector module nor the host should load in production.

The inspector relies on Vue's development component metadata and does not
depend on a particular router or localization library.

Import `@remakelive/ui/devtools.css` for the inspector's utility styles, or
generate compatible utilities by scanning the packaged
`packages/devtools/*.vue` files. The supplied stylesheet contains global utility
classes and a reset, so hosts with conflicting utilities should prefer their own
scoped build. Its controls use the host's theme tokens and component styles.
The inspector teleports its panel to `body`. Put `class="rm-theme"` on the
`body` or `html` element so the panel inherits its positioning and color tokens.

`packages/tokens`, `packages/icons`, `packages/themes` and `packages/devtools` are private source packages used by this repository; they are not separate published npm packages. Icons are also exported from the UI package's `/icons` entrypoint. The development inspector needs an adapter for UI controls, translations, routes and property lookup; the gallery provides one.

## Development

```sh
bun install
bun test tests
bun run build
```

`bun run build` builds the standalone library and TypeScript declarations. `bun run build:demo` builds the standalone gallery separately.
The `tests/consumer` fixture can be copied to a clean directory and installed
with a packed UI tarball (`npm install /path/to/remakelive-ui.tgz`). Run
`npm run typecheck` and `npm run verify` there; start
`npm run dev -- --port 4399 --strictPort` and run `npm run browser` for the
Chromium interaction smoke.

## License

[MIT](LICENSE). The original components and tokens were extracted from TikTools.
