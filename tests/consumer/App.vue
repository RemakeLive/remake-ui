<script setup lang="ts">
import { defineAsyncComponent, provide, ref, shallowReactive } from 'vue';
import { Button, ColorField, FormRow } from '@remakelive/ui';
import { CodeEditor, LogViewer, SchemaRenderer, type LogEntry, type SchemaNode } from '@remakelive/ui/advanced';
import { Dialog, Disclosure, FileDrop, ImportDialog, JsonDiff, JsonEditor, JsonView, Menu, Notification, SchemaForm, SearchSelect, Table, Tabs, uiLocaleKey, type JsonObject, type MenuEntry, type TabOption, type TableColumn } from '@remakelive/ui/advanced';
import { IconClose } from '@remakelive/ui/icons';
import { JsonEditor as RawEditor } from '@remakelive/ui';
import { TagsInput } from '@remakelive/ui/advanced';

const locale = ref('en');
provide(uiLocaleKey, {
  locale,
  t: key => key === 'common.close' ? (locale.value === 'es' ? 'Cerrar' : 'Close') : key,
  n: value => String(value),
  localizedText: value => typeof value === 'string' ? value : '',
});

const dialog = ref(false);
const importOpen = ref(false);
const importTab = ref('manual');
const imported = ref('');
const importCount = ref(0);
const color = ref('#123456');
const showInspector = ref(false);
const InspectorHost = import.meta.env.DEV ? defineAsyncComponent(() => import('./InspectorHost.vue')) : undefined;

function onImported(text: string): void {
  imported.value = text;
  importCount.value++;
}

const tab = ref<'one' | 'two'>('one');
const tabs: TabOption<'one' | 'two'>[] = [{ value: 'one', label: 'First' }, { value: 'two', label: 'Second' }];
const menuOpen = ref(false);
const menuAnchor = ref<HTMLElement | null>(null);
const menuItems: MenuEntry[] = [{ id: 'open', label: 'Open item' }];
const selected = ref('');
const choice = ref('');
const choices = [{ value: 'one', label: 'First choice' }, { value: 'two', label: 'Second choice' }];
const model = ref<JsonObject>({ name: 'Ada', settings: { count: 2 } });
const schema: JsonObject = { type: 'object', required: ['name'], properties: {
  name: { type: 'string', title: 'Name', description: 'Project title' },
  level: { type: 'integer', title: 'Level', enum: [0, 1], default: 0 },
  ratio: { type: 'number', title: 'Ratio', default: 0.25 },
  settings: { type: 'object', title: 'Settings' },
} };
const hints = { fields: {
  name: { template: true }, settings: { showIf: { key: 'level', equals: 1 }, advanced: true },
} };
const draftErrors = ref<Readonly<Record<string, string>>>({});
const source = ref('{"raw":true}');
const extraAttrs = ref(false);
const rawText = ref('{}');
const tags = ref<string[]>([]);
const shared = [1];
const branches = ref([shared, [2], shared]);
const shallowBranches = shallowReactive([shared, [2], shared]);
class SerializedRecord {
  #items = ['private item'];
  toJSON() { return this.#items; }
}
const serialized = ref(new SerializedRecord());
const copiedText = ref('');
const recordId = ref(1);
const record = ref<JsonObject>({ details: {} });
const locked = ref(false);
const recordErrors = ref<Readonly<Record<string, string>>>({});
const original = { details: { count: 2 } };
const documentValue = ref({ details: { count: 2 } });
const rows = [{ id: 'a', name: 'First row' }];
const columns: TableColumn[] = [{ key: 'name', label: 'Project' }];
const rowKey = (row: { id: string; name: string }) => row.id;
const pasted = ref('');
const nested = ref<JsonObject>({ settings: { options: { count: 1 } }, enabled: true });
const saved = ref('');
const code = ref('first document');
const templateEditor = ref<InstanceType<typeof CodeEditor> | null>(null);
const logs = ref<LogEntry[]>([{ id: 1, level: 'info', message: 'First project', source: 'app' }]);
const copyable = ref(true);
const layout: SchemaNode = {
  type: 'card', title: 'Example configuration', children: [
    { type: 'checkbox', label: 'Enable saving', bind: 'enabled' },
    { type: 'form', bind: 'settings', schema: { properties: { options: { type: 'object', title: 'Options' } } } },
    { type: 'button', action: 'save', label: 'Save settings', disabledWhen: { bind: 'enabled', values: [false] } },
  ],
};
function onAction(name: string, values: JsonObject) {
  if (name === 'save') saved.value = JSON.stringify(values);
}
</script>

<template>
  <main>
    <input aria-label="Unrelated input">
    <div data-testid="dynamic-attrs">
      <RawEditor v-model="rawText" label="Form JSON" :rows="1" v-bind="extraAttrs ? { name: 'data', required: true } : {}" />
      <label>Categories <TagsInput v-model="tags" v-bind="extraAttrs ? { 'aria-invalid': true } : {}" /></label>
      <button type="button" @click="extraAttrs = !extraAttrs">Toggle field attributes</button>
    </div>
    <Disclosure title="Color settings">
      <FormRow data-testid="color-row" label="Color" hint="Choose a color" error="Invalid color">
        <ColorField v-model="color" />
      </FormRow>
    </Disclosure>
    <FormRow data-testid="hidden-row" label="Visible field">
      <input type="hidden" value="ignored">
      <input type="text">
    </FormRow>
    <FormRow data-testid="explicit-row" label="Explicit field" for="explicit-field">
      <input type="text">
      <input id="explicit-field" type="text">
    </FormRow>
    <button type="button" @click="dialog = true">Open dialog</button>
    <button type="button" @click="importOpen = true">Open import</button>
    <button type="button" @click="locale = 'es'">Spanish</button>
    <Button data-testid="library-inspect-target" variant="primary">Library target</Button>
    <button v-if="InspectorHost" type="button" @click="showInspector = !showInspector">Load inspector</button>
    <InspectorHost v-if="showInspector && InspectorHost" />
    <Dialog v-model:open="dialog" title="Example dialog">
      <Tabs v-model="tab" :tabs="tabs" label="Example tabs">
        <p>{{ tab }}</p>
      </Tabs>
      <button ref="menuAnchor" type="button" @click="menuOpen = true">Actions</button>
      <Menu v-model:open="menuOpen" :anchor="menuAnchor" :items="menuItems" @select="selected = $event.label" />
      <output data-testid="menu-result">{{ selected }}</output>
      <SearchSelect v-model="choice" :options="choices" aria-label="Choice" />
      <output data-testid="choice-result">{{ choice }}</output>
      <SchemaForm
        v-model="model"
        :schema="schema"
        :ui-hints="hints"
        :suggestions-for="() => [{ value: 'project', label: 'Insert project' }]"
        :field-errors="model.name ? {} : { name: 'Enter a name', settings: 'Review settings' }"
        @draft-errors="draftErrors = $event"
      />
      <output data-testid="schema-result">{{ model.name }}</output>
      <output data-testid="schema-model">{{ JSON.stringify(model) }}</output>
      <output data-testid="draft-errors">{{ JSON.stringify(draftErrors) }}</output>
      <JsonEditor v-model="source" label="Raw JSON" :rows="2" @copy="copiedText = $event" />
      <output data-testid="copied-text">{{ copiedText }}</output>
      <output data-testid="source-text">{{ JSON.stringify(source) }}</output>
      <button type="button" @click="source = '['">Replace source</button>
      <button type="button" @click="source = '{\r\n}'">Use CRLF</button>
      <button type="button" @click="documentValue.details.count++">Increment count</button>
      <JsonView :value="documentValue" label="Document" switchable />
      <JsonDiff :before="original" :after="documentValue" label="Changes" />
      <Notification message="Saved" />
      <Table :rows="rows" :columns="columns" :row-key="rowKey" />
      <FileDrop title="Drop file" hint="Choose a file" browse-label="Browse" paste-label="Paste" paste-blocked-label="Blocked" clipboard-label="Clipboard" unreadable-label="Unreadable" @content="pasted = $event" />
      <output data-testid="paste-result">{{ pasted }}</output>
      <IconClose :size="16" />
    </Dialog>
    <ImportDialog v-model:open="importOpen" v-model:tab="importTab" title="Import" :tabs="[{ value: 'manual', label: 'Manual' }]" @content="onImported">
      <template #manual-lead><input aria-label="Manual note"></template>
    </ImportDialog>
    <output data-testid="import-result">{{ imported }}</output>
    <section data-testid="record-form">
      <SchemaForm
        v-if="!record.finished"
        :key="recordId"
        :model-value="record"
        :schema="{ properties: { details: { type: 'object', title: 'Details', readOnly: locked } } }"
        @update:model-value="record = { ...$event, finished: true }"
        @draft-errors="recordErrors = $event"
      />
      <output>{{ JSON.stringify(recordErrors) }}</output>
      <button type="button" @click="recordId++">Next record</button>
      <button type="button" @click="locked = !locked">Change permissions</button>
    </section>
    <div v-for="(items, key) in { branches, shallowBranches }" :key="key" :data-testid="key">
      <JsonView mode="tree" :value="items" :copyable="false" />
      <button type="button" @click="items.unshift([0])">Prepend branch</button>
    </div>
    <output data-testid="import-count">{{ importCount }}</output>
    <div data-testid="serialized"><JsonView :value="serialized" switchable /></div>
    <SchemaRenderer v-model="nested" :schema="layout" @action="onAction" />
    <output data-testid="saved">{{ saved }}</output>
    <CodeEditor ref="templateEditor" v-model="code" aria-label="Template source" :rows="2" />
    <button type="button" @click="templateEditor?.replaceSelection('snippet')">Insert snippet</button>
    <button type="button" @click="code = 'next document'">Replace template</button>
    <section data-testid="logs">
      <LogViewer :entries="logs" :copyable="copyable" :downloadable="false" />
      <button type="button" @click="logs = [{ id: 2, level: 'info', message: 'Second project', source: 'app' }]">Switch project</button>
      <button type="button" @click="copyable = false">Disable copy</button>
    </section>
  </main>
</template>
