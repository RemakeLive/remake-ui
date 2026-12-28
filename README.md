# Remake UI

Remake UI is a Vue 3 component library extracted from RemakeLive Studio. It provides accessible, themeable controls, layout primitives, overlays, feedback components and data displays. The gallery also includes a visual constructor for composing portable components.

## Install

Install the stable package from [GitHub Releases](https://github.com/RemakeLive/remake-ui/releases/tag/v0.3.0).

```sh
npm install https://github.com/RemakeLive/remake-ui/releases/download/v0.3.0/remakelive-ui-0.3.0.tgz
```

Check the tarball’s SHA-256 against the digest on the release page or the attached `.sha256` file. Vue `^3.5.0` is a peer dependency.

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

## Sign-in and registration

Starting with [v0.5.0-dev.9](https://github.com/RemakeLive/remake-ui/releases/tag/v0.5.0-dev.9), `AccountForm` shares one email and password form between sign-in and registration. The host supplies the translated `AccountFormLabels`, a password rule for new accounts, and an async authentication callback. The callback receives the trimmed email, the unmodified password and the registration flag. Handle failures in the callback and pass a safe message through `error`. The form clears the password and resets its visibility after every request or mode change.

```vue
<AccountForm
  v-model:registering="registering"
  :labels="labels"
  :authenticate="authenticate"
  :validate-registration-password="validNewPassword"
  :error="error"
  @update:registering="error = ''"
>
  <template #description>Use the same account on all your devices.</template>
  <template #feedback="{ message }">{{ message }}</template>
</AccountForm>
```

Import `AccountForm` from `@remakelive/ui` and include `@remakelive/ui/styles.css`. Use `compact` inside an existing settings panel. Optional `emailPrefix`, `passwordPrefix` and `passwordHint` slots customize the fields. The form generates unique IDs by default. Set `field-prefix`, `heading-id` or `password-hint-id` for existing external references. The component performs no requests or storage of its own and keeps its field models out of the presentation inspector.

## Settings panels and metrics

Use `SettingsSection` to group related controls in a named section. It accepts a title, an optional description, and slots for the icon, description, actions, rows and footer. Each `SettingsRow` links its help to the control group. Use `for` to label a single input and `#details` to place an expanded editor across both columns. Below 32rem of available panel width, ordinary controls move under their labels while switches stay beside them.

```vue
<SettingsSection title="Appearance" description="Choose how the workspace looks.">
  <template #actions><Button @click="reset">Reset</Button></template>
  <SettingsRow label="Name" for="name">
    <TextField id="name" v-model="name" />
  </SettingsRow>
  <SettingsRow label="Reduce motion" toggle>
    <Switch v-model="reduced" aria-label="Reduce motion" />
  </SettingsRow>
  <template #footer><Button variant="primary" @click="save">Save changes</Button></template>
</SettingsSection>
```

Import these components from `@remakelive/ui` with the shared stylesheet. The settings recipes live in `primitives.css`. For summaries use `MetricStrip` from `@remakelive/ui/charts` with `charts.css`. Its standard grid fits two figures per row at 320px and wraps long translated labels. Set `compact` for a vertical sidebar. Escape dismisses a trend preview even when keyboard focus is elsewhere.

## Gallery and constructor

Explore the [gallery](https://remakelive.github.io/remake-ui/) or open the [visual builder](https://remakelive.github.io/remake-ui/#/builder).

Open the builder in the gallery to edit the travel card or start with a blank canvas from project options. Insert blocks, rearrange them by drag and drop or with `Alt` + arrow keys in Layers, and edit the selected block or canvas. Preview mode enables interaction without editing controls. Save stores a design locally; an unsaved draft is retained while navigating within the current session. Export produces validated JSON or a Vue component with the current appearance tokens. Imported JSON cannot execute HTML.

The gallery's Appearance panel stores local theme preferences. Its component playground supports property edits, theme comparison, code generation, event inspection and an advisory accessibility check.

## Theming and customization

Every public component consumes semantic CSS custom properties under `.rm-theme`; dark is the default and `data-theme="light"` selects the light palette. Consumers can define their own theme by overriding tokens on `.rm-theme` or on a nested/ancestor wrapper without editing components. Custom accents drive primary actions, selected items, focus rings, hover/active states and disabled tokens, while error/warning/success colours stay semantic. Put `.rm-theme` on `html` or `body` when UI is teleported to `body` (devtools, overlays).

See [docs/theming.md](docs/theming.md) for the supported token API, custom-theme and component-scoped examples, the appearance generator/export format, and [docs/theme-audit.md](docs/theme-audit.md) for the full component coverage matrix and intentional exceptions.

The Appearance panel includes representative presets (RemakeLive Studio dark/light, default, light, compact, dark emerald, warm light, high contrast), and the `ThemeCustomization` gallery example demonstrates token-scoped component customization. Gallery screenshots for representative themes are in `docs/screenshots/`; `tests/theme-browser.mjs` verifies interactive states in Chromium.

```
docs/screenshots/gallery-dark-default.png
docs/screenshots/gallery-dark-emerald.png
docs/screenshots/gallery-light-violet.png
docs/screenshots/gallery-light-amber.png
```

Run `bun install` and `bun run dev` to explore the gallery locally. No RemakeLive Studio checkout is required. The [private compatibility kit](demo/catalog-kit/README.md) and original advanced components were adapted from MIT-licensed RemakeLive Studio commit `0d1634de59212e3a715e7bf0c47fe03a68d91277`. Additional form, review, editor, feedback and chart components are adapted from [RemakeLive Studio](https://github.com/RemakeLive/remakelive-studio/tree/remake/src/web). The demo kit stays outside the public UI package.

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

### Template variables

Set `template: true` in a string field's UI hint. Supply
`suggestionsFor(fieldKey)` to `SchemaForm` with all paths available in the current
record. The existing insert button stays available. The same editor can be
used directly with a native input or, with `multiline`, a textarea.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { TemplateEditor, type TemplateSuggestion } from '@remakelive/ui/advanced'

const message = ref('Hello {{ project.name }}')
const paths: TemplateSuggestion[] = [
  { value: 'project.name', label: 'Project', example: 'North' },
  { value: 'project.total', label: 'Total', type: 'number', sample: 0, sampleAllowed: true },
]
</script>

<template>
  <TemplateEditor v-model="message" aria-label="Message" :suggestions="paths" multiline />
</template>
```

Type `{{` followed by a path or use Ctrl+Space within an expression. The first
50 matching paths appear. Use the arrow keys and Enter to choose, or Escape to
dismiss. Tab leaves the field unless you set `accept-on-tab`. Hover, tap or
move the caret into a token to inspect it. Insertion preserves literal paths
and surrounding fallback branches such as `|| 'Guest'`.

The editable input uses the combobox role. Its expanded state tracks the
suggestion list. The textarea retains its native multiline textbox role.
Both keep focus in the field and identify the active list option. Read-only
fields allow token inspection and suppress completion.

Pass only authorized metadata. Supply the latest permitted `sample` with
`sampleAllowed: true` to preview it. Otherwise the editor shows the configured
`example`, then `type`, then a localized missing-sample message. Setting
`sensitive: true` masks previews. Omit secrets from every property, including
labels. The editor performs no network lookups. Hosts fetching samples must
discard replies for old records or permissions and key the editor by record
to isolate selection and undo history.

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

[MIT](LICENSE). The original components and tokens were extracted from RemakeLive Studio.


## Interaction motion

Optional interaction motion is off by default. Opt in for an app with `app.provide(componentMotionKey, true)` or for a Vue subtree with `provideComponentMotion(enabledRef)`. Both are exported by `@remakelive/ui`; Teleport does not break the scope. Load the documented core and advanced stylesheets. The gallery's `#/motion` lab lets you toggle motion on real components. OS reduced motion overrides the setting.

The motion policy covers dialogs/drawers/command palettes, popup menus and selectors, disclosures, tabs, floating panels, notifications and toasts. It also covers feedback on a control the user just operated: button presses, checkbox marks, radio dots, switch thumbs, the segmented selection and the chevrons that show an open state. Keep decorative icons, text inputs, tables, static indicators, and helper/label content still. Brief color feedback, tooltip fades, the switch thumb and determinate progress use the `--duration-*` tokens without opting in; those tokens are zero under reduced motion. Semantic busy indicators keep their separate, reduced-motion-aware behavior. These transitions use CSS and Vue; there is no new motion runtime dependency.

### Navigation feedback

In `#/motion`, choose a workspace screen or tab, or select **Play flow**.
Escape pauses playback. Selecting a destination takes over. With OS reduced
motion the same button advances one step per activation.

Use a persistent surface inside a viewport with room for the small entrance.
Keep routing, history, scroll, permissions and focus in the host. For example,
for a vertical list in visual order, after opting in on an ancestor:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useComponentMotion, useNavigationMotion } from '@remakelive/ui';

const names = ['Feed', 'Automations', 'Points'];
const index = ref(0);
const surface = ref<HTMLElement | null>(null);
const motion = useComponentMotion();
const navigation = useNavigationMotion(surface, () => index.value,
  (to, from) => ({ axis: 'y', distance: to - from }));
</script>
<template>
  <button v-for="(name, i) in names" :key="name" @click="index = i"
    :aria-current="index === i ? 'page' : undefined">{{ name }}</button>
  <section ref="surface">
    <h2 aria-live="polite" :data-rm-motion="motion">
      <span :key="index" class="rm-destination">{{ names[index] }}</span>
    </h2>
    <slot :screen="names[index]" />
  </section>
</template>
```

Use `axis: 'x'` for a horizontal row, negative distances for earlier visual
positions and zero when order is unknown. Travel and duration are bounded.
The surface should have no other translation or opacity animation.
After a commit, await `navigation.settled()` for the surface entrance.
For controlled advanced `Tabs`, await Vue's `nextTick()` before calling
`tabsRef.value.settled()` on the child. A superseded entrance resolves
`false`. A fresh destination without motion resolves immediately after render.
The signal covers content travel only. Recheck the host's current route,
scope and target readiness separately. Call `navigation.cancel()` to
interrupt without changing selection. Keep the live region mounted and key
only its destination label. The accent remains visible with motion disabled.

### Shared elements in the Automations lab

Open `#/motion` and choose **Play tabs**, or follow **Full workspace** to
`#/motion/automations`. The highlight behind **Welcome chat** moves to the
linked **Welcome** row on Actions. Opening a row moves the surface up
to the editor header. Back returns it to that row. Labels fade in place. Use the arrows to switch
tabs, open a row and return with Back, or filter the list. Motion follows
the same opt-in setting as the other interactions. Reduced motion replaces
automatic playback with manual steps. The standalone view inherits the
gallery theme and respects the system motion preference.

The local English fixture follows RemakeLive Studio's web demo at
[the Automations screen](https://remakelive.stream/remakelive-studio/demo/?locale=en&theme=dark&route=/automations). Its data resets on
unmount. Use this to compare Events and Actions. The surrounding menus,
profile and connection status provide context. The editor supports a local
subset of triggers and fields, and tests preview text without execution.
There are no cloud operations, device actions or connections.

Use the generic primitive on a persistent, positioned stage. Supply your
own stable identifiers on DOM elements in its subtree. For example, after
enabling motion on an ancestor:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { useSharedNavigation } from '@remakelive/ui';

const stage = ref<HTMLElement | null>(null);
const detail = ref(false);
const { move } = useSharedNavigation(stage);
function toggle() {
  const next = !detail.value;
  return move(() => { detail.value = next; }, next ? 1 : -1);
}
</script>

<template>
  <button @click="toggle">{{ detail ? 'Back' : 'Open' }}</button>
  <section ref="stage" style="position:relative; min-height:160px">
    <div v-if="detail">
      <div aria-hidden="true" data-rm-anchor="item" data-rm-surface
        style="height:36px;background:var(--color-accent);border-radius:12px"></div>
      <h2 data-rm-block>Welcome</h2>
      <p data-rm-block>Write to the log</p>
    </div>
    <div v-else style="text-align:right">
      <p data-rm-block>Linked action</p>
      <div aria-hidden="true" data-rm-anchor="item" data-rm-surface
        style="height:20px;width:40%;margin-left:auto;background:var(--color-accent);border-radius:4px"></div>
    </div>
  </section>
</template>
```

- Use one nonempty `data-rm-anchor` value per identity per view. Give
  the element a measurable box. Duplicated identities are skipped.
- Add `data-rm-surface` to an empty, decorative anchor on both sides to
  morph a solid fill, border, radius and shadow across scroll boundaries.
  The fallback paints an inert layer from the measured boxes. Keep labels
  and interactive controls outside the surface.
- Mark separate, non-nested entering and leaving blocks with
  `data-rm-block`. On advanced Tabs set `host-panel-motion` to avoid
  a second panel entrance while retaining the tab indicator.
- `move` accepts a synchronous host commit and a direction of 1 or -1.
  Await it for completion. A newer move, cancellation, or unmount
  supersedes the prior request and resolves it false. The host owns
  selection, focus and history. Use `cancel()` to interrupt explicitly.

The native path requires element-scoped View Transitions. Browsers with
only document-wide support use measured Web Animations. A rejected native
prepaint reuses the captured geometry after the update without replaying
the commit. Disabled motion and unsupported animation APIs still render
the destination.

### Tutorial gallery

Open `#/tutorials` to resize the gallery or open it in a dialog. The catalog
includes copyable Vue examples for `TutorialGallery`, `TutorialCard`, `TutorialDetail`,
`TutorialSteps`, `TutorialPreview` and `TutorialFrame`. Import them from `@remakelive/ui`.

Pass `categories` (unique ID, label, optional Vue icon and color), `entries`
(unique ID, category ID, title, description and steps), `labels` and `locale`.
The host supplies localized count formatters through `labels.guides` and
`labels.steps`. Reserve the empty string for the unfiltered or unselected state.
Use optional `v-model:query`, `v-model:category`, `v-model:sort` and
`v-model:selected` to preserve navigation in a parent. Unmapped entries
trigger a flat list so every guide stays accessible.

Handle `@launch` with the selected entry to run a tour in your app. Set
`read-only` for reference material or provide an entry's `requirement` to
explain why it cannot start. The `preview` and `actions` slots receive
`{ entry, index, step }`. Use `v-model:step` for the zero-based selection.
Custom actions own their availability checks. Applications provide completion
through `entry.completed`.

Use `TutorialPreview` for a component and `TutorialFrame` for a complete,
trusted demo screen. The frame expects stable `stepIds` and a same-origin
document for two-way synchronization. The child posts
`{ type: 'remake-tutorial:step', step: id }` on each displayed step and
`{ type: 'remake-tutorial:end' }` on close. It accepts
`{ type: 'remake-tutorial:select', step: id }` only from its own parent and
origin. The child owns navigation, capabilities and task completion.

The lab uses RemakeLive Studio's real demo workspace with fixture data. To refresh
the snapshot, run `bun scripts/sync-tutorials.ts /path/to/remakelive-studio`.
For local browser tests, use three terminals and keep both servers running.

1. In a [RemakeLive Studio checkout](https://github.com/RemakeLive/remakelive-studio), start the demo.

   ```sh
   bun ci
   bun scripts/task.ts demo dev
   ```

2. In Remake UI, start the gallery with the local demo proxy.

   ```sh
   bun install --frozen-lockfile
   TIKTOOLS_DEMO_ORIGIN=http://127.0.0.1:4174 bun run dev --host 127.0.0.1 --port 4187 --strictPort
   ```

3. In Remake UI, run the gallery checks and walk all embedded guides.
   Install Playwright in a temporary directory to keep the project lockfile unchanged.

   ```sh
   runner=$(mktemp -d)
   npm install --prefix "$runner" --no-save playwright@1.61.1
   "$runner/node_modules/.bin/playwright" install chromium
   cp tests/tutorial-browser.mjs "$runner/"
   ALL_TOURS=1 node "$runner/tutorial-browser.mjs"
   ```

The test defaults to `http://127.0.0.1:4187/`. Set `TUTORIAL_URL` to use
another gallery URL, including its trailing slash. Vite proxies only the demo path.

Deploy the matching RemakeLive Studio demo before publishing the Remake UI gallery.
The Pages workflow checks every guide in Spanish and English against the live
demo on pull requests and again before deployment. A mismatch reports the tour,
language, expected title and actual title. If the demo changed, synchronize
`demo/tutorials/tours.json` from the deployed RemakeLive Studio source (or deploy a
compatible RemakeLive Studio build), then rerun the check. Do not bypass the compatibility
gate: the gallery and embedded demo must agree before publication.

### Collection controls

Import these components from `@remakelive/ui` with `@remakelive/ui/styles.css`.
The gallery includes runnable examples under `#/component/<name>`.

- `AdaptiveSegmented` shares a single `v-model` between radio buttons and a
  compact combo box. Supply localized `options` and an `aria-label`. Omit
  `compact` for automatic measurement or bind it when the parent chooses the layout.
- `CatalogRow` renders a list item inside a host list. Pass `title`, an optional
  `description` and `openable` to receive `@open`. Put independent controls in
  `#leading` or `#actions`, supplementary content in `#metadata` and a decorative
  icon in `#trailing`.
- `TaskProgress` accepts a localized `label`, optional `status` and a numeric
  `value` with `max` defaulting to 100. Leave the value unset for indeterminate
  work. The host owns cancellation and retry through `#actions`. Set `state` to
  `queued`, `running`, `succeeded`, `failed` or `cancelled`.
- `Avatar` accepts `handle` for account initials, `colorful` for a stable palette
  and `decorative` when adjacent text already names the person. The image falls
  back to initials on error and retries when its URL changes.

With the gallery running, copy `tests/collections-browser.mjs` to the same
Playwright runner directory described above and run it with Node.

### AdaptiveHeader

Open `#/component/AdaptiveHeader` for a working Vue example or `#/headers` to
compare strategies at the same width. The leading slot holds navigation, the
default slot fills the remaining space and the actions slot holds commands.

```vue
<script setup lang="ts">
import { AdaptiveHeader } from '@remakelive/ui';
import '@remakelive/ui/styles.css';
</script>

<template>
  <AdaptiveHeader strategy="balanced">
    <template #leading><strong>Projects</strong></template>
    <input type="search" aria-label="Search projects" />
    <template #actions>
      <button aria-label="New project">+ <span data-header-caption>New project</span></button>
    </template>
  </AdaptiveHeader>
</template>
```

The header measures its groups inside the parent and rechecks after resizing,
font loading and content changes. Give the parent a constrained width.
Set `--header-min` to adjust the preferred minimum for the flexible slot.
The default strategy favors one row. Use `labels` to keep navigation labels
or `actions` to keep commands visible when a second row fits.

- Mark optional text beside an icon with `data-header-caption` and retain an
  accessible name on the button. Mark inactive navigation labels with
  `data-header-label` to hide them visually while preserving their accessible text.
- Mark a command `data-header-optional` only when an equivalent menu item
  is available. The slots receive `{ layout, overflow }` for that menu.
- Compound widgets can pass a `groups` selector, render their existing DOM
  in the default slot and style the measured states via `[data-header~="rows"]`,
  `short`, `icons` and `overflow`. In this mode the widget owns its grid.
- The final `scroll` layout keeps intrinsically oversized groups reachable.
  Listen to `@layout` for the selected layout.

The same Vue SFC ships independently under `packages/adaptive-header`.
Run `bun pm pack` there to create a source package for Vue-aware bundlers.
Import its stylesheet from `@remakelive/adaptive-header/style.css`.

## Workspace components

The [screens lab](https://remakelive.github.io/remake-ui/#/screens) loads ten scenarios from the RemakeLive Studio demo. Its language selector controls the embedded app independently of the English or Spanish catalog. It supports Spanish, English, Portuguese, French, Japanese and Chinese. Use the slider to change the available width, or open the current scenario in a new tab. The overflow indicator measures the same-origin document. Individual scrollable tables and lists can still scroll within it.

| Surface | Components | State owned by the consumer |
| --- | --- | --- |
| Records and rankings | EntityList, EditorActions, RankList | Selection, validation and persistence |
| Points and analytics | AdaptiveDataTable, DataFilterBar, DateRangePresets | Rows, sort order, filters and date models |
| Live activity | ActivityFeed, EventCard, InspectorPanel, ProfileHeader | Events, selected viewer, active tab and actions |
| Application shell | WorkspaceLayout, WorkspaceNavigation, StatusBar, ConnectionStatus | Routes, drawer state and session lifecycle |

Each catalog entry includes an interactive Vue example with public imports. Pass localized labels and already formatted values. For router integration, provide a link component and destinations with a `to` field. External links use `href`. Items without either destination emit a selection from a button.

The [builder](https://remakelive.github.io/remake-ui/#/builder) can insert a connection, profile and event together. Each block remains editable. Undo removes the whole insertion. TaskProgress is available separately under indicators.

VirtualList accepts `follow` and `paused` to follow appended rows and suspend automatic scrolling. PropertyGrid accepts `readonly` and a field-to-label map. CommandPalette accepts consecutive items with the same `group` and localized close, clear and empty labels.

### Appearance presets

Starting with `0.5.0-dev.6`, import `appearancePreset`, `appearancePresetIds`, `appearanceAccentColors` and `appearanceTokens` from `@remakelive/ui/themes`. Apply the generated CSS properties to the `.rm-theme` container; the catalog and consumers share the same presets and accent palette.

Hosts that assemble stylesheets in a fixed order can use `@remakelive/ui/base-controls.css` for buttons, alerts and empty states and `@remakelive/ui/fields.css` for form fields. These files have no CSS imports. The full stylesheet already includes both.
