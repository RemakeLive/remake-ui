<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue';
import { Button, Switch, TextField, useSharedNavigation } from '../src';
import { ContextMenu, Dialog, IconButton, Menu, Table, Tabs } from '../src/advanced';
import { IconChat, IconCopy, IconFilter, IconHash, IconMoreVertical, IconPlay, IconPlus, IconPuzzle,
  IconSearch, IconTrash, IconVolume, IconZap } from '../packages/icons/index';
import AutomationShell from './AutomationShell.vue';
import AutomationEditor from './AutomationEditor.vue';

type Kind = 'events' | 'actions';
type Area = Kind | 'variables';
type Row = NonNullable<InstanceType<typeof AutomationEditor>['$props']['record']>;
const props = defineProps<{ standalone?: boolean }>();
const records = ref<Record<Kind, Row[]>>({
  events: [{ id: 'chat', name: 'Welcome chat', type: 'Someone comments', detail: 'no conditions', enabled: true }],
  actions: [
    { id: 'webhook', name: 'Notify webhook', detail: 'POST hooks.example.test', type: 'Call a URL', enabled: true },
    { id: 'applause', name: 'Play applause', detail: '/demo/applause.ogg', type: 'Play a sound', enabled: true },
    { id: 'speak', name: 'Speak chat', detail: 'demo.audio.speak', type: 'Speak with Demo Audio', enabled: true },
    { id: 'welcome', name: 'Welcome', detail: 'Hello {{ user.nickname }}', type: 'Write to the log', enabled: true },
  ],
});
function links(row: Row) {
  const ids = row.settings?.actions ?? (row.id === 'chat' ? ['welcome'] : []);
  return records.value.actions.filter(action => ids.includes(action.id));
}
const original = JSON.stringify(records.value);
const tabs = computed(() => [
  { value: 'events', label: `Events (${records.value.events.length})`, icon: IconZap, guide: 'automation-tab-events' },
  { value: 'actions', label: `Actions (${records.value.actions.length})`, icon: IconPlay, guide: 'automation-tab-actions' },
  { value: 'variables', label: 'Variables', icon: IconHash },
] as const);
const area = ref<Area>('events');
const kind = computed<Kind>(() => area.value === 'actions' ? 'actions' : 'events');
const events = computed(() => kind.value === 'events');
const stage = ref<HTMLElement | null>(null);
const motion = useSharedNavigation(stage);
const narrow = window.matchMedia('(width < 700px)');
const phone = ref(narrow.matches);
function resize() { phone.value = narrow.matches; }
narrow.addEventListener('change', resize);
const search = computed(() => events.value ? 'Search events…' : 'Search actions…');
const queries = ref({ events: '', actions: '' });
const sorts = ['Name A–Z', 'Name Z–A', 'Enabled first', 'Disabled first'];
const order = ref({ events: 0, actions: 0 });
const sortOpen = ref(false);
const sortAnchor = shallowRef<HTMLElement | null>(null);
const rows = computed(() => {
  const sort = order.value[kind.value];
  const query = queries.value[kind.value].trim().toLowerCase();
  return records.value[kind.value].filter(row => [row.name, row.detail, row.type].join(' ').toLowerCase().includes(query))
    .sort((a, b) => {
      const delta = Number(b.enabled) - Number(a.enabled);
      if (sort >= 2 && delta) return sort === 2 ? delta : -delta;
      return a.name.localeCompare(b.name) * (sort === 1 ? -1 : 1);
    });
});
const columns = computed(() => [
  { key: 'enabled', label: 'On', width: '52px', align: 'center' as const },
  { key: 'name', label: 'Name', width: events.value ? (phone.value ? '50%' : '32%') : (phone.value ? '55%' : '38%') },
  { key: 'type', label: events.value ? 'Trigger' : 'Type', width: events.value && !phone.value ? '30%' : undefined },
  ...(phone.value ? [] : events.value ? [{ key: 'actions', label: 'Actions' }] :
    [{ key: 'lastRun', label: 'Last run', width: '110px', align: 'end' as const }]),
  { key: 'menu', label: '', width: '40px', align: 'center' as const },
]);
const editor = ref<{ kind: Kind; record: Row | null } | null>(null);
const choosing = ref(false);
const editing = computed(() => editor.value && !choosing.value);
const target = ref<Row>();
const deleting = ref(false);
const changes = ref(false);
let serial = 0;
function rowMenu(event: MouseEvent | KeyboardEvent) {
  const id = (event.target as HTMLElement).closest<HTMLElement>('[data-row-id]')?.dataset.rowId;
  target.value = rows.value.find(item => item.id === id);
}
function menuButton(event: MouseEvent) {
  const node = event.currentTarget as HTMLElement;
  const box = node.getBoundingClientRect();
  node.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.right, clientY: box.bottom }));
}
function rowAction(id: string) {
  const row = target.value;
  if (!row) return;
  if (id === 'duplicate') {
    const copy = { ...row, id: 'copy-' + ++serial, name: row.name + ' (copy)' };
    // A duplicate has its own identity while preserving the event's action links.
    if (kind.value === 'events' && !row.settings) copy.settings = { method: 'POST', url: '', body: '', timeout: 15,
      actions: links(row).map(action => action.id), cooldown: 0, condition: null };
    records.value[kind.value].push(copy);
  }
  if (id === 'delete') deleting.value = true;
}
function remove() {
  records.value[kind.value] = records.value[kind.value].filter(row => row.id !== target.value?.id);
  deleting.value = false;
}

const selected = ref<string | null>(null);
const linked = computed(() => {
  const chat = records.value.events.find(event => event.id === 'chat');
  return chat && links(chat).some(action => action.id === 'welcome');
});
let returnTo: 'new' | 'table' = 'table';
async function edit(id: string | null) {
  const record = rows.value.find(row => row.id === id) ?? null;
  returnTo = record ? 'table' : 'new';
  selected.value = id;
  await nextTick();
  if (!record && !events.value) {
    choosing.value = true;
    editor.value = { kind: kind.value, record };
    return;
  }
  await motion.move(() => { editor.value = { kind: kind.value, record }; }, 1);
}
async function close() {
  const completed = await motion.move(() => {
    editor.value = null;
    choosing.value = false;
    void nextTick(() => {
      stage.value?.querySelector<HTMLElement>(returnTo === 'table' ? '.base-table' : '[data-guide=automation-new-record]')?.focus();
    });
  }, -1);
  if (completed || !editor.value) selected.value = null;
}
function save(row: Row) {
  const list = records.value[kind.value];
  const existing = list.find(item => item.id === row.id);
  if (existing) Object.assign(existing, row);
  else list.push({ ...row, id: 'new-' + ++serial });
  void close();
}

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const manual = ref(reduced.matches);
const playing = ref(false);
let generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
function stop() {
  playing.value = false;
  generation++;
  clearTimeout(timer);
}
async function select(next: Area) {
  if (next === area.value) { motion.cancel(); return true; }
  const position = (value: Area) => tabs.value.findIndex(t => t.value === value);
  const direction = position(next) > position(area.value) ? 1 : -1;
  return motion.move(() => {
    area.value = next;
    selected.value = null;
    sortOpen.value = false;
  }, direction);
}
function play() {
  if (playing.value) return stop();
  const current = ++generation;
  playing.value = true;
  async function advance() {
    const done = await select(area.value === 'events' ? 'actions' : 'events');
    if (current !== generation) return;
    if (!done || manual.value) return stop();
    timer = setTimeout(advance, 1400);
  }
  void advance();
}
function preference() { manual.value = reduced.matches; stop(); }
reduced.addEventListener('change', preference);
onBeforeUnmount(() => {
  reduced.removeEventListener('change', preference);
  narrow.removeEventListener('change', resize);
  stop();
});
const globals = ref([{ key: 'goal', type: 'Number', value: '100' }, { key: 'greeting', type: 'Text', value: 'Hello' }]);
const saved = ref(JSON.stringify(globals.value));
</script>

<template>
  <section class="automation-demo" :class="{ standalone: props.standalone }" aria-label="Automation comparison" @keydown.esc="stop">
    <header v-if="!standalone" class="demo-tools">
      <h2>Automations</h2>
      <a href="#/motion/automations">Full workspace</a>
      <Button size="sm" :disabled="!!editor" :pressed="playing" @click="play">{{ manual ? 'Next tab' : playing ? 'Pause tabs' : 'Play tabs' }}</Button>
    </header>
    <div class="demo-window" @pointerdown.capture="stop" @focusin="stop" @keydown.capture="stop" @click.capture="stop">
      <AutomationShell :events="records.events.length" :actions="records.actions.length">
        <section ref="stage" class="automation-stage">
          <section v-if="!editing" class="automation-library" aria-label="Events">
            <Tabs class="automation-library__tabs" :model-value="area" :tabs="tabs" label="Automations"
              host-panel-motion @update:model-value="select">
              <ContextMenu v-if="area !== 'variables'" :items="[{ id: 'duplicate', label: 'Duplicate', icon: IconCopy }, { id: 'delete', label: 'Delete', icon: IconTrash }]"
                @open="rowMenu" @select="rowAction($event.id)">
                <div class="automation-library__pane">
                  <div class="automation-library__toolbar">
                    <TextField v-model="queries[kind]" class="automation-library__search" type="search" :placeholder="search" :aria-label="search">
                      <template #prefix><IconSearch /></template>
                    </TextField>
                    <select aria-label="Owning profile"><option>Default</option></select>
                    <Button aria-label="Sync changes" @click="changes = true">Changes</Button>
                    <IconButton class="automation-library__sort" :class="{ 'automation-library__sort--active': order[kind] }"
                      :label="'Sort: ' + sorts[order[kind]]" variant="default" aria-haspopup="menu" :aria-expanded="sortOpen"
                      @click="sortAnchor = $event.currentTarget as HTMLElement; sortOpen = true"><IconFilter /></IconButton>
                    <Menu v-model:open="sortOpen" :items="sorts.map((label, i) => ({ id: String(i), label, checked: i === order[kind] }))"
                      :anchor="sortAnchor" placement="bottom-end" @select="order[kind] = Number($event.id)" />
                    <Button variant="primary" data-guide="automation-new-record" @click="edit(null)">
                      <template #icon><IconPlus /></template>{{ events ? 'New event' : 'New action…' }}
                    </Button>
                  </div>
                  <Table class="automation-library__table" :columns="columns" :rows="rows" :row-key="row => row.id" selectable
                    :data-guide="events ? 'automation-events' : 'automation-actions'" :selected="selected" @update:selected="edit">
                    <template #cell-enabled="{ row }">
                      <span v-if="selected ? selected === row.id : linked && row.id === (events ? 'chat' : 'welcome')"
                        class="automation-library__surface" :class="{ destination: !events }"
                        :data-rm-anchor="selected ? 'record-surface' : 'linked-action'" data-rm-surface aria-hidden="true"></span>
                      <span data-rm-block @pointerdown.stop><Switch v-model="row.enabled" :aria-label="'Enable ' + row.name" /></span>
                    </template>
                    <template #cell-name="{ row }">
                      <span class="automation-library__name" data-rm-block>{{ row.name }}</span>
                      <span class="automation-library__sub" data-rm-block>{{ row.detail }}</span>
                    </template>
                    <template #cell-type="{ row }">
                      <span class="automation-library__type" data-rm-block>
                        <component :is="row.id === 'welcome' ? IconChat : row.id === 'speak' ? IconVolume : IconPuzzle" v-if="!events" class="automation-library__type-icon" />
                        <span class="automation-library__ellipsis">{{ row.type }}</span>
                      </span>
                    </template>
                    <template #cell-actions="{ row }">
                      <template v-for="(action, i) in links(row)" :key="action.id">
                        <template v-if="i">, </template>
                        <span data-rm-block>{{ action.name }}</span>
                      </template>
                      <span v-if="!links(row).length" data-rm-block>—</span>
                    </template>
                    <template #cell-lastRun><span data-rm-block>never</span></template>
                    <template #cell-menu="{ row }">
                      <span data-rm-block @pointerdown.stop>
                        <IconButton :label="'Actions for ' + row.name" size="sm" aria-haspopup="menu" @click="menuButton"><IconMoreVertical /></IconButton>
                      </span>
                    </template>
                    <template #empty>No matching records</template>
                  </Table>
                </div>
              </ContextMenu>
              <div v-else class="automation-library__area" data-rm-block>
                <Button @click="globals.push({ key:'', type:'Text', value:'' })">Add global</Button>
                <Button :disabled="JSON.stringify(globals) === saved" @click="globals = JSON.parse(saved)">Discard changes</Button>
                <Button :disabled="JSON.stringify(globals) === saved" @click="saved = JSON.stringify(globals)">Save globals</Button>
                <div v-for="(item, i) in globals" :key="i" class="global-row">
                  <TextField v-model="item.key" aria-label="Key" />
                  <select v-model="item.type" aria-label="Type"><option>Text</option><option>Number</option></select>
                  <TextField v-model="item.value" aria-label="Value" />
                  <IconButton label="Remove global" @click="globals.splice(i, 1)"><IconTrash /></IconButton>
                </div>
              </div>
            </Tabs>
          </section>
          <AutomationEditor v-if="editor" :kind="editor.kind" :record="editor.record" :actions="records.actions"
            @open="choosing = false" @close="close" @save="save" />
        </section>
      </AutomationShell>
      <Dialog v-model:open="deleting" title="Delete" @keydown.esc="deleting = false">
        <p>Delete {{ target?.name }}?</p>
        <template #footer><Button @click="deleting = false">Cancel</Button><Button variant="danger" @click="remove">Delete</Button></template>
      </Dialog>
      <Dialog v-model:open="changes" :title="'Changes · ' + (events ? 'Events' : 'Actions')">
        <p>Compared with this device’s reference copy, not with Cloud. Nothing is sent.</p>
        <p>{{ original === JSON.stringify(records) ? 'No changes to review' : 'Local changes' }}</p>
      </Dialog>
    </div>
  </section>
</template>

<style>
.automation-demo .demo-tools { display: flex; align-items: center; gap: 12px; margin-block: 8px; }
.automation-demo .demo-tools h2 { margin: 0 auto 0 0; font-size: var(--font-size-lg); }
.automation-demo .demo-tools a { color: var(--color-text-accent); }
.automation-demo .demo-window { --automation-shell-height: 100%; height: 640px; container-type: inline-size; }
.automation-demo.standalone .demo-window { height: 100dvh; }
.automation-stage { position: relative; isolation: isolate; height: 100%; min-width: 0; overflow: clip; }
.automation-stage [data-rm-anchor] { display: inline-block; max-width: 100%; vertical-align: middle; }
.automation-stage .base-tabs__indicator { --duration-slow: 335ms; --ease-out: cubic-bezier(.3,.06,.26,1); height: 3px; }
.automation-stage select { color: var(--color-text); background: var(--color-bg-panel); border: 1px solid var(--color-border); border-radius: var(--radius-md); height: var(--control-height-md); font-size: var(--font-size-xs); padding-inline: 4px; }
.global-row { display: grid; grid-template-columns: 1fr auto 1fr auto; gap: 8px; margin: 8px; }
/* src/web/widgets/automation-library/ui/AutomationLibrary.vue. */
.automation-library {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: var(--border-width) solid var(--color-border-subtle);
  background: var(--color-bg-panel);
}

.automation-library__tabs {
  height: 100%;
}

/* Events / Actions split the pane evenly at full control height. */
.automation-library__tabs .base-tabs__list {
  padding: var(--space-2) var(--space-3) 0;
}

.automation-library__tabs .base-tabs__tab {
  flex: 1;
  min-width: 0;
  height: var(--control-height-lg);
}

.automation-library__tabs .base-tabs__tab[aria-selected='true'] {
  font-weight: var(--font-weight-semibold);
}

.automation-library__pane {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.automation-library__toolbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-3);
  border-bottom: var(--border-width) solid var(--color-border-subtle);
}

.automation-library__search {
  flex: 1;
  min-width: 0;
}

.automation-library__sort {
  position: relative;
  flex: none;
}

/* A dot marks a non-default order. */
.automation-library__sort--active::after {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent-hover);
  content: '';
}

.automation-library__area {
  overflow-y: auto;
}

.automation-library__table {
  flex: 1;
  min-height: 0;
}

/* The linked record owns the surface. Cells retain their native layout and focus. */
.automation-library__table tr[data-row-id] { position: relative; isolation: isolate; }
.automation-library__table .base-table__row[aria-selected="true"] { background: transparent; color: inherit; }
.automation-library__table td:first-child { overflow: visible; }
.automation-library__surface {
  position: absolute;
  inset: 1px 2px;
  z-index: -1;
  pointer-events: none;
  background: color-mix(in srgb, var(--color-text-accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-text-accent) 55%, transparent);
  border-radius: 5px;
  box-shadow: inset 4px 0 var(--color-text-accent);
}
.automation-library__surface.destination {
  background: color-mix(in srgb, var(--color-text-accent) 14%, transparent);
  border-color: var(--color-text-accent);
  border-radius: 9px;
  box-shadow: inset 5px 0 var(--color-text-accent), 0 2px 5px var(--color-shadow);
}

/* Name cells stack a title and a subtitle: give them room to breathe. */
.automation-library__table .base-table__cell {
  height: 40px;
  padding-block: var(--space-2);
  line-height: var(--line-height-tight);
}

.automation-library__name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.automation-library__sub,
.automation-library__warning {
  display: block;
  margin-top: var(--space-1);
  overflow: hidden;
  color: var(--color-text-subtle);
  font-size: var(--font-size-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.automation-library__warning {
  color: var(--color-warning);
}

.automation-library__ellipsis {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.automation-library__type {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

.automation-library__type .automation-library__ellipsis {
  flex: 1;
  min-width: 0;
}

.automation-library__type-icon {
  flex: none;
  color: var(--color-text-subtle);
}

.automation-library__failed {
  color: var(--color-danger-hover);
}

@media (width < 900px) {
  .automation-library__toolbar {
    flex-wrap: wrap;
    row-gap: var(--space-2);
  }
}

@container (width < 700px) {
  .automation-shell { --control-height-sm: 22px; --control-height-md: 26px; --control-height-lg: 32px; }
  .automation-library__table .base-table__table { table-layout: fixed; }
  .automation-library__toolbar .base-button { padding-inline: 8px; }
  .automation-library__toolbar { gap: 4px; }
  .automation-library__tabs .base-tabs__tab { padding-inline: 3px; }
}
</style>
