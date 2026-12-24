<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Disclosure } from '../src';
import { defaultAppearance, exportAppearanceCss, importAppearanceCss, parseAppearance, tikToolsAppearance, type Appearance } from './appearance';

const { t } = useI18n();
const settings = defineModel<Appearance>({ required: true });
const props = defineProps<{ theme: 'dark' | 'light' }>();
const root = ref<HTMLElement | null>(null);
const trigger = ref<InstanceType<typeof Button> | null>(null);
const open = ref(false);
const copied = ref('');
const transfer = ref('');
const presetName = ref('');
const presets = ref<{ name: string; settings: Appearance }[]>([]);
const swatches = ['#d81b3c', '#6d8cf0', '#7c3aed', '#eab308', '#10b981', '#0ea5e9', '#c2410c'];
const surfaceLabels = computed(() => ({ app: t('appearance.surfaceApp'), panel: t('appearance.surfacePanel'), card: t('appearance.surfaceCard'), control: t('appearance.surfaceControl') }));
const builtins = computed(() => [
  { name: t('appearance.presetTikTools'), settings: tikToolsAppearance('dark') },
  { name: t('appearance.presetTikToolsLight'), settings: tikToolsAppearance('light') },
  { name: t('appearance.presetDefault'), settings: defaultAppearance() },
  { name: t('appearance.presetLight'), settings: { ...defaultAppearance(), mode: 'light' as const, accent: '#5b52d6' } },
  { name: t('appearance.presetCompact'), settings: { ...defaultAppearance(), density: 'compact' as const } },
  { name: t('appearance.presetEmerald'), settings: {
    ...defaultAppearance(), accent: '#10b981', radius: 10,
    surfaces: { app: '#0f1c17', panel: '#16261f', card: '#1d3329', control: '#243d31' },
    borderColor: '#3c6b58', borderOpacity: 80, shadow: 'soft' as const,
  } },
  { name: t('appearance.presetWarmLight'), settings: {
    ...defaultAppearance(), mode: 'light' as const, accent: '#c2410c', radius: 12,
    surfaces: { app: '#f7f1e8', panel: '#fffaf3', card: '#ffffff', control: '#fff5e8' },
    borderColor: '#d9c7b2', borderOpacity: 90, shadow: 'soft' as const,
  } },
  { name: t('appearance.presetHighContrast'), settings: {
    ...defaultAppearance(), accent: '#facc15', radius: 2,
    borderWidth: 2, borderColor: '#ffffff', borderOpacity: 70, shadow: 'none' as const, weight: 500 as const,
  } },
]);
watch(settings, () => { copied.value = ''; }, { deep: true, flush: 'sync' });
watch(() => props.theme, () => { copied.value = ''; }, { flush: 'sync' });
function reset() { settings.value = defaultAppearance(); }
function setSurface(key: keyof Appearance['surfaces'], value: string) {
  const candidate = { ...settings.value, surfaces: { ...settings.value.surfaces, [key]: value } };
  try { settings.value = parseAppearance(candidate); }
  catch { copied.value = t('appearance.surfaceIncompatible'); }
}
async function copyTokens() {
  try { await navigator.clipboard.writeText(exportAppearanceCss(settings.value, props.theme)); copied.value = t('appearance.tokensCopied'); }
  catch { copied.value = t('appearance.copyFailed'); }
}
function persistPresets() {
  try { localStorage.setItem('remake-ui:appearance-presets:v1', JSON.stringify(presets.value)); }
  catch { copied.value = t('appearance.presetsSaveFailed'); }
}
function savePreset() {
  const name = presetName.value.trim().slice(0, 60);
  if (!name) { copied.value = t('appearance.enterName'); return; }
  presets.value = [...presets.value.filter(item => item.name !== name), { name, settings: parseAppearance(settings.value) }];
  persistPresets();
  presetName.value = '';
  copied.value = t('appearance.presetSaved');
}
function applyPreset(preset: Appearance) { settings.value = parseAppearance(preset); }
function deletePreset(name: string) { presets.value = presets.value.filter(item => item.name !== name); persistPresets(); }
function exportJson() { transfer.value = JSON.stringify(settings.value, null, 2); copied.value = t('appearance.jsonReady'); }
function importText() {
  try {
    settings.value = transfer.value.trimStart().startsWith('/*') ? importAppearanceCss(transfer.value.trim()) : parseAppearance(JSON.parse(transfer.value));
    copied.value = t('appearance.appearanceImported');
  } catch { copied.value = t('appearance.importFailed'); }
}
async function importFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  if (file.size > 100_000) { copied.value = t('appearance.fileTooLarge'); return; }
  try { transfer.value = await file.text(); importText(); } catch { copied.value = t('appearance.fileUnreadable'); }
  (event.target as HTMLInputElement).value = '';
}
function outside(event: PointerEvent) { if (root.value && !root.value.contains(event.target as Node)) open.value = false; }
function key(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) { open.value = false; trigger.value?.$el.focus(); }
}
onMounted(() => {
  document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key);
  try {
    const saved: unknown = JSON.parse(localStorage.getItem('remake-ui:appearance-presets:v1') ?? '[]');
    if (Array.isArray(saved)) presets.value = saved.slice(0, 50).map(item => {
      if (typeof item?.name !== 'string' || !item.name.trim() || item.name.length > 60) throw new Error();
      return { name: item.name, settings: parseAppearance(item.settings) };
    });
  } catch { presets.value = []; }
});
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', key); });
</script>

<template>
  <div ref="root" class="appearance">
    <Button ref="trigger" class="appearance__trigger" size="sm" :aria-expanded="open" aria-controls="appearance-panel" @click="open = !open">{{ $t('appearance.title') }}</Button>
    <section v-if="open" id="appearance-panel" class="appearance__panel" :aria-label="$t('appearance.panelLabel')">
      <div class="appearance__heading"><strong>{{ $t('appearance.title') }}</strong><Button size="sm" variant="ghost" @click="reset">{{ $t('appearance.reset') }}</Button></div>
      <p>{{ $t('appearance.intro') }}</p>
      <label>{{ $t('appearance.theme') }}<select v-model="settings.mode"><option value="dark">{{ $t('appearance.dark') }}</option><option value="light">{{ $t('appearance.light') }}</option><option value="system">{{ $t('appearance.system') }}</option></select></label>
      <label>{{ $t('appearance.density') }}<select v-model="settings.density"><option value="compact">{{ $t('appearance.densityCompact') }}</option><option value="normal">{{ $t('appearance.densityNormal') }}</option><option value="spacious">{{ $t('appearance.densitySpacious') }}</option><option value="custom">{{ $t('appearance.densityCustom') }}</option></select></label>
      <label v-if="settings.density === 'custom'">{{ $t('appearance.height') }} <span>{{ settings.height }} px</span><input v-model.number="settings.height" type="range" min="24" max="48" /></label>
      <label>{{ $t('appearance.radius') }} <span>{{ settings.radius }} px</span><input v-model.number="settings.radius" type="range" min="0" max="24" /></label>
      <label class="appearance__color">{{ $t('appearance.accentColor') }}<input v-model="settings.accent" type="color" :aria-label="$t('appearance.accentColor')" /></label>
      <div class="appearance__swatches" :aria-label="$t('appearance.accentColors')"><button v-for="color in swatches" :key="color" type="button" :style="{ background: color }" :aria-label="$t('appearance.accentSwatch', { color })" :aria-pressed="settings.accent === color" @click="settings.accent = color"></button></div>
      <label class="appearance__check"><input v-model="settings.dots" type="checkbox"  /> {{ $t('appearance.dottedBackground') }}</label>
      <label class="appearance__check"><input v-model="settings.source" type="checkbox"  /> {{ $t('appearance.showSource') }}</label>
      <Disclosure :title="$t('appearance.surfaces')" dense><div v-for="(label, key) in surfaceLabels" :key="key" class="appearance__surface"><label>{{ label }}<input :value="settings.surfaces[key] ?? (theme === 'dark' ? '#24272e' : '#ffffff')" type="color" @input="setSurface(key, ($event.target as HTMLInputElement).value)" /></label><Button size="sm" variant="ghost" :aria-label="$t('appearance.surfaceReset', { label })" @click="delete settings.surfaces[key]">{{ $t('appearance.automatic') }}</Button></div></Disclosure>
      <Disclosure :title="$t('appearance.typography')" dense>
        <label>{{ $t('appearance.fontFamily') }}<select v-model="settings.font"><option value="sans">Sans</option><option value="brand">Public Sans</option><option value="mono">{{ $t('appearance.fontMono') }}</option><option value="serif">{{ $t('appearance.fontSerif') }}</option></select></label>
        <label>{{ $t('appearance.fontSize') }} {{ settings.fontSize }} px<input v-model.number="settings.fontSize" type="range" min="12" max="18" /></label>
        <label>{{ $t('appearance.fontWeight') }}<select v-model.number="settings.weight"><option :value="400">{{ $t('appearance.weightNormal') }}</option><option :value="500">{{ $t('appearance.weightMedium') }}</option><option :value="600">{{ $t('appearance.weightSemibold') }}</option></select></label>
      </Disclosure>
      <Disclosure :title="$t('appearance.bordersShadowMotion')" dense>
        <label>{{ $t('appearance.borderWidth') }} {{ settings.borderWidth }} px<input v-model.number="settings.borderWidth" type="range" min="0" max="3" /></label>
        <label>{{ $t('appearance.borderColor') }}<input :value="settings.borderColor || '#888888'" type="color" @input="settings.borderColor = ($event.target as HTMLInputElement).value" /></label>
        <Button size="sm" variant="ghost" @click="settings.borderColor = ''">{{ $t('appearance.automaticColor') }}</Button>
        <label>{{ $t('appearance.borderOpacity') }} {{ settings.borderOpacity }} %<input v-model.number="settings.borderOpacity" type="range" min="0" max="100" /></label>
        <label>{{ $t('appearance.shadow') }}<select v-model="settings.shadow"><option value="none">{{ $t('appearance.shadowNone') }}</option><option value="soft">{{ $t('appearance.shadowSoft') }}</option><option value="medium">{{ $t('appearance.shadowMedium') }}</option><option value="raised">{{ $t('appearance.shadowRaised') }}</option></select></label>
        <label>{{ $t('appearance.finish') }}<select v-model="settings.finish"><option value="flat">{{ $t('appearance.finishFlat') }}</option><option value="tactile">{{ $t('appearance.finishTactile') }}</option></select></label>
        <label>{{ $t('appearance.motion') }}<select v-model="settings.motion"><option value="none">{{ $t('appearance.motionNone') }}</option><option value="fast">{{ $t('appearance.motionFast') }}</option><option value="normal">{{ $t('appearance.motionNormal') }}</option></select></label>
      </Disclosure>
      <Disclosure :title="$t('appearance.presets')" dense>
        <div v-for="preset in builtins" :key="preset.name" class="appearance__preset"><span>{{ preset.name }}</span><Button size="sm" @click="applyPreset(preset.settings)">{{ $t('appearance.apply') }}</Button></div>
        <div v-for="preset in presets" :key="preset.name" class="appearance__preset"><span>{{ preset.name }}</span><Button size="sm" @click="applyPreset(preset.settings)">{{ $t('appearance.apply') }}</Button><Button size="sm" variant="ghost" :aria-label="$t('appearance.deletePreset', { name: preset.name })" @click="deletePreset(preset.name)">{{ $t('appearance.delete') }}</Button></div>
        <label>{{ $t('appearance.presetName') }}<input v-model="presetName" maxlength="60" /></label><Button size="sm" @click="savePreset">{{ $t('appearance.savePreset') }}</Button>
      </Disclosure>
      <Disclosure :title="$t('appearance.importExport')" dense>
        <label>{{ $t('appearance.jsonOrCss') }}<textarea v-model="transfer" rows="5" spellcheck="false"></textarea></label>
        <div class="appearance__actions"><Button size="sm" @click="exportJson">{{ $t('appearance.exportJson') }}</Button><Button size="sm" @click="importText">{{ $t('appearance.importText') }}</Button><Button size="sm" @click="copyTokens">{{ $t('appearance.copyCssTokens') }}</Button></div>
        <label>{{ $t('appearance.importFile') }}<input type="file" accept=".json,.css,application/json,text/css" @change="importFile" /></label>
      </Disclosure>
      <span class="appearance__copied" role="status">{{ copied }}</span>
    </section>
  </div>
</template>
