<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { Button, Checkbox, ComboBox, Disclosure, NumberInput, SearchInput, Section, Switch, TextField } from '../src';
import { ConfirmDialog, Dialog, IconButton, TemplateEditor } from '../src/advanced';
import { IconCheck, IconChevronLeft, IconFlask, IconPlus, IconUndo } from '../packages/icons/index';

interface Settings {
  method: string; url: string; body: string; timeout: number;
  actions: string[]; cooldown: number; condition: string | null;
}
interface Row {
  id: string; name: string; detail: string; type: string; enabled: boolean;
  settings?: Settings;
}
const props = defineProps<{ kind: 'events' | 'actions'; record: Row | null; actions: Row[] }>();
const emit = defineEmits<{ close: []; open: []; save: [record: Row] }>();
const types = [
  { type: 'Write to the log', key: 'core.log', label: 'Message', help: 'Leave a line in the automation log.' },
  { type: 'Call a URL', key: 'core.fetch', label: 'Body', help: 'POST or GET event data to a server or webhook.' },
  { type: 'Play a sound', key: 'audio.play', label: 'File', help: 'Play a local audio file without copying it into RemakeLive Studio.' },
  { type: 'Speak with Demo Audio', key: 'demo.audio.speak', label: 'Text', help: 'Simulated text-to-speech action owned by the demo audio plugin.' },
];
const options = (values: string[]) => values.map(value => ({ value, label: value }));
const triggers = options(['Someone comments', 'Someone follows', 'Someone sends a gift', 'Someone shares']);
const variables = [
  { value: 'event.user.uniqueId', label: 'Username', example: 'maya' },
  { value: 'user.nickname', label: 'Nickname', example: 'Maya' },
  { value: 'event.comment', label: 'Comment', example: 'Hello!' },
];
const event = props.kind === 'events';
const choosing = ref(!event && !props.record);
const search = ref('');
const confirmClose = ref(false);
const heading = ref<HTMLElement>();
const body = ref<InstanceType<typeof TemplateEditor>>();
const address = ref<InstanceType<typeof TemplateEditor>>();
const output = ref('');
const matches = (text: string) => text.toLowerCase().includes(search.value.trim().toLowerCase());
const filtered = computed(() => props.actions.filter(a => matches(a.name))
  .sort((a, b) => Number(original.settings.actions.includes(b.id)) - Number(original.settings.actions.includes(a.id))));
const choices = computed(() => types.filter(item => matches(item.type)));
const initial = props.record;
const defaults: Settings = {
  method: 'POST', url: initial?.id === 'webhook' ? 'https://hooks.example.test/live' : '',
  body: initial?.id === 'webhook' ? '{"viewer":"{{ event.user.uniqueId }}"}'
    : initial?.id === 'speak' ? '{{ event.comment }}' : event ? '' : initial?.detail ?? '',
  timeout: 15, actions: initial?.id === 'chat' ? ['welcome'] : [], cooldown: 0, condition: null,
};
const original = {
  name: initial?.name ?? 'New event', enabled: initial?.enabled ?? false,
  type: initial?.type ?? triggers[0].value, settings: initial?.settings ?? defaults,
};
const draft = ref({ ...original, settings: { ...original.settings } });
const settings = computed(() => draft.value.settings);
const info = computed(() => types.find(item => item.type === draft.value.type));
const webhook = computed(() => info.value?.key === 'core.fetch');
const host = computed(() => {
  try {
    const url = new URL(settings.value.url);
    return ['http:', 'https:'].includes(url.protocol) ? url.hostname : '';
  } catch { return ''; }
});
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(original));
const valid = computed(() => !!draft.value.name.trim() && (!webhook.value || !!host.value)
  && (settings.value.condition === null || !!settings.value.condition.trim()));
// The table selects on pointerdown. Let the browser finish its default
// focus handling first, without stealing focus from a subsequent interaction.
function focusTitle() {
  const node = heading.value;
  if (!node) return;
  requestAnimationFrame(() => {
    if (node.isConnected && document.activeElement === document.body) node.focus({ preventScroll: true });
  });
}
onMounted(focusTitle);
function choose(type: string) {
  original.name = original.type = type;
  discard();
  choosing.value = false;
  emit('open');
  void nextTick(focusTitle);
}
function discard() {
  draft.value = { ...original, settings: { ...original.settings } };
  output.value = '';
}
function toggleAction(id: string, checked: boolean) {
  const current = settings.value.actions;
  settings.value.actions = checked ? [...current, id] : current.filter(value => value !== id);
}
function save() {
  if (!valid.value) return;
  const { name, type, enabled, settings } = draft.value;
  const detail = event ? (settings.condition ? '1 condition' : 'no conditions')
    : webhook.value ? settings.method + ' ' + host.value
    : info.value?.key === 'demo.audio.speak' ? info.value.key : settings.body;
  emit('save', { id: initial?.id ?? crypto.randomUUID(), name: name.trim(), type, enabled, detail, settings });
}
function back() {
  if (dirty.value) confirmClose.value = true;
  else emit('close');
}
function preview() {
  const selected = props.actions.filter(row => settings.value.actions.includes(row.id)).map(row => row.name);
  const result = event ? selected.join(', ') || 'No actions selected'
    : webhook.value ? settings.value.method + ' ' + host.value : settings.value.body;
  output.value = 'Local preview · ' + result;
}
</script>

<template>
  <Dialog v-if="choosing" :open="true" title="New action" :width="680" @update:open="emit('close')">
    <p>Built-in types need nothing else. The rest come from installed plugins.</p>
    <SearchInput v-model="search" label="Search action types" clear-label="Clear" placeholder="Search action types…" />
    <template v-for="group in ['Built-in', 'Demo Audio']" :key="group">
      <h4>{{ group }}</h4>
      <div class="choices">
        <Button v-for="item in choices.filter(t => t.key.startsWith('demo.') === (group === 'Demo Audio'))"
          :key="item.key" @click="choose(item.type)">
          <strong>{{ item.type }}</strong> <code>{{ item.key.split('.').pop() }}</code>
          <small>{{ item.help }}</small>
        </Button>
      </div>
    </template>
    <p v-if="!choices.length" role="status">No matching action types.</p>
  </Dialog>
  <section v-else class="editor" aria-label="Automation editor">
    <header>
      <span v-if="record" class="automation-library__surface destination" data-rm-anchor="record-surface"
        data-rm-surface aria-hidden="true"></span>
      <IconButton label="Back" size="sm" @click="back"><IconChevronLeft /></IconButton>
      <h2 ref="heading" tabindex="-1" data-rm-block>{{ draft.name || 'Untitled' }}</h2>
      <small v-if="info">{{ info.key.startsWith('demo.') ? 'Demo Audio' : 'Built-in' }} · {{ info.key.split('.').pop() }}</small>
      <IconButton :label="event ? 'Test event' : 'Test action'" variant="default" size="sm" :disabled="!valid" @click="preview"><IconFlask /></IconButton>
      <IconButton label="Discard changes" size="sm" :disabled="!dirty" @click="discard"><IconUndo /></IconButton>
      <IconButton label="Save" size="sm" variant="primary" :disabled="!valid || (!!record && !dirty)" @click="save"><IconCheck /></IconButton>
    </header>
    <div class="scroll" data-rm-block>
      <div class="columns">
        <div>
          <Section title="General" :description="info?.help">
            <template #actions><Switch v-model="draft.enabled">{{ draft.enabled ? 'Enabled' : 'Disabled' }}</Switch></template>
            <TextField v-model="draft.name" aria-label="Name" placeholder="Name" />
            <ComboBox v-if="event" v-model="draft.type" :options="triggers" aria-label="Trigger" />
          </Section>
          <Section v-if="event" title="Conditions">
            <p v-if="settings.condition === null">No conditions: the event always fires.</p>
            <TextField v-else v-model="settings.condition" aria-label="Username equals" placeholder="Username equals…" />
            <IconButton v-if="settings.condition === null" label="Add condition" size="sm" variant="default" @click="settings.condition = ''"><IconPlus /></IconButton>
            <Button v-else size="sm" @click="settings.condition = null">Remove condition</Button>
          </Section>
          <Section v-else-if="webhook" title="Permissions">
            <div class="permission">Network <code>{{ host || '—' }}</code></div>
            <div class="permission">Capabilities <code>http.request</code></div>
          </Section>
        </div>
        <div v-if="event">
          <Section title="Actions">
            <template #actions><SearchInput v-model="search" label="Search actions" placeholder="Search actions…" clear-label="Clear" /></template>
            <div v-for="a in filtered" :key="a.id" class="action">
              <Checkbox :model-value="settings.actions.includes(a.id)" @update:model-value="toggleAction(a.id, $event)">{{ a.name }}</Checkbox>
              <code>{{ types.find(t => t.type === a.type)?.key }}</code>
            </div>
            <p v-if="!filtered.length">No matching actions.</p>
          </Section>
          <Section title="Cooldown"><NumberInput v-model="settings.cooldown" label="Seconds" :min="0" /></Section>
        </div>
        <Section v-else title="Settings">
          <template v-if="webhook">
            <div class="setting">Method <ComboBox v-model="settings.method" :options="options(['GET', 'POST'])" aria-label="Method" /></div>
            <div class="setting">URL <TemplateEditor ref="address" v-model="settings.url" :suggestions="variables" aria-label="URL" />
              <IconButton label="Insert username in URL" variant="default" @click="address?.insert('{{ event.user.uniqueId }}')"><IconPlus /></IconButton>
            </div>
          </template>
          <div v-if="!webhook || settings.method === 'POST'" class="setting">{{ info?.label }}
            <TemplateEditor ref="body" v-model="settings.body" :suggestions="variables" :multiline="info?.key !== 'audio.play'" :rows="5" :aria-label="info?.label" />
            <IconButton label="Insert nickname" variant="default" @click="body?.insert('{{ user.nickname }}')"><IconPlus /></IconButton>
          </div>
          <Disclosure v-if="webhook" title="Advanced options" :count="1" dense>
            <NumberInput v-model="settings.timeout" label="Timeout (seconds)" :min="1" />
          </Disclosure>
        </Section>
      </div>
      <h4>Test output</h4>
      <p role="status">{{ output || 'Run a test to see the result here.' }}</p>
    </div>
    <ConfirmDialog v-model:open="confirmClose" title="Discard changes?" message="Your unsaved edits will be lost." confirm-label="Discard" @confirm="emit('close')" />
  </section>
</template>

<style scoped>
.editor { display: grid; grid-template-rows: 32px minmax(0, 1fr); height: 100%; min-width: 0; box-sizing: border-box; container-type: inline-size; border: 1px solid var(--color-border-subtle); background: var(--color-bg-panel); }
header { position: relative; isolation: isolate; display: flex; align-items: center; gap: 6px; padding: 0 6px; background: var(--color-bg-panel-header); }
h2, h4, p { margin: 0; font-size: inherit; }
h2, header small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
h4 { margin: 8px 0 6px; }
small, h4, p, code { color: var(--color-text-muted); font-size: var(--font-size-sm); }
header :deep(button:nth-last-child(3)) { margin-left: auto; }
.scroll { overflow: auto; padding: 8px; overflow-wrap: anywhere; }
.columns { display: grid; align-items: start; gap: 8px; grid-template-columns: repeat(2,minmax(0,1fr)); }
.columns > div { display: grid; gap: 8px; min-width: 0; }
.columns :deep(.base-section__body) { padding: 8px; gap: 4px; }
.columns :deep(.base-section__header) { padding: 0 8px; color: var(--color-text-muted); }
.columns :deep(.base-switch) { flex-direction: row-reverse; color: var(--color-text); }
.columns :deep(.rm-search) { width: min(160px,42cqi); }
.columns :deep(.rm-field) { display: flex; align-items: center; gap: 8px; }
.columns :deep(.rm-field label) { flex: none; }
.columns :deep(.rm-input) { min-width: 0; }
.action code { display: block; color: var(--color-text-subtle); }
.permission, .setting { display: grid; grid-template-columns: 78px minmax(0,1fr) auto; align-items: baseline; gap: 8px; }
.permission { color: var(--color-text-muted); }
.permission code { justify-self: start; background: var(--color-bg-control); padding: 2px 6px; }
.setting { grid-template-columns: 28% minmax(0,1fr) auto; text-align: right; }
.setting > * { text-align: left; }
.choices { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(190px,100%),1fr)); gap: 6px; }
.choices button { min-height: 64px; height: auto; padding: 6px 8px; text-align: left; justify-content: flex-start; }
.choices :deep(.base-button__label) { white-space: normal; }
.choices small { display: block; margin-top: 4px; }
@container (max-width: 635px) {
  .columns { grid-template-columns: minmax(0,1fr); }
  header small { display: none; }
  .setting { grid-template-columns: 54px minmax(0,1fr) auto; }
}
</style>
