<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button, Disclosure } from '../src';
import Preview from './Preview.vue';
import { appearanceTokens, exportAppearanceCss, type Appearance } from './appearance';
import { exampleCode } from './codegen';
import { controlsFor, type PropValue } from './previewProps';
import type { CatalogEntry } from './catalog';

const { t } = useI18n();
const props = defineProps<{ entry: CatalogEntry; overrides: Record<string, PropValue>; appearance: Appearance; theme: 'dark' | 'light' }>();
const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLElement | null>(null);
const tab = ref<'preview' | 'code' | 'events' | 'accessibility'>('preview');
const width = defineModel<number | null>('width', { default: null });
const customWidth = ref(768);
watch(width, value => { if (value !== null) customWidth.value = value; }, { immediate: true });
const fullscreen = ref(false);
const fallbackFull = ref(false);
const bothThemes = defineModel<boolean>('compare', { default: false });
const statesOpen = ref(false);
const events = ref<string[]>([]);
const report = ref({ focusable: 0, unlabeled: 0, missingAlt: 0 });
const copied = ref('');
const code = computed(() => exampleCode(props.entry.id, props.overrides, props.entry.exampleSource));
const stateLabels: Record<string, string> = { normal: 'playground.states.normal', hover: 'playground.states.hover', focus: 'playground.states.focus', active: 'playground.states.active', checked: 'playground.states.checked', disabled: 'playground.states.disabled', loading: 'playground.states.loading', error: 'playground.states.error' };
const controls = computed(() => props.entry.exampleSource ? [] : controlsFor(props.entry.id));
const variantControls = computed(() => controls.value.filter(control => control.kind === 'select' && ['variant', 'tone', 'size'].includes(control.key)));
const statesSupported = computed(() => variantControls.value.length > 0 || ['BaseButton', 'BaseTextField', 'BasePasswordField', 'BaseTextArea', 'BaseEmptyState', 'BaseNotification', 'BaseCheckbox', 'BaseSwitch', 'BaseSlider'].includes(props.entry.id));
const paneStyle = (theme: 'dark' | 'light') => appearanceTokens(props.appearance, theme);
function setWidth(value: number | null) {
  width.value = value === null ? null : Math.max(280, Math.min(1600, Math.round(value)));
  if (width.value !== null) customWidth.value = width.value;
}
function inputWidth(event: Event) {
  const value = Number((event.target as HTMLInputElement).value);
  if (Number.isFinite(value)) setWidth(value);
}
let dragStart: { x: number; width: number } | undefined;
function drag(event: PointerEvent) {
  event.preventDefault();
  dragStart = { x: event.clientX, width: width.value ?? canvas.value?.clientWidth ?? 768 };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
}
function move(event: PointerEvent) { if (dragStart) setWidth(dragStart.width + event.clientX - dragStart.x); }
function endDrag() { dragStart = undefined; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', endDrag); window.removeEventListener('pointercancel', endDrag); }
function resizeKey(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Home') setWidth(280);
  else if (event.key === 'End') setWidth(1600);
  else setWidth((width.value ?? canvas.value?.clientWidth ?? 768) + (event.key === 'ArrowRight' ? 10 : -10));
}
async function toggleFullscreen() {
  if (document.fullscreenElement === root.value) { await document.exitFullscreen(); return; }
  if (fallbackFull.value) { fallbackFull.value = false; fullscreen.value = false; return; }
  try { if (!root.value?.requestFullscreen) throw new Error(); await root.value.requestFullscreen(); }
  catch { fallbackFull.value = true; fullscreen.value = true; }
}
function fullChange() { fullscreen.value = document.fullscreenElement === root.value; }
function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && fallbackFull.value) { fallbackFull.value = false; fullscreen.value = false; }
}
function tabKey(event: KeyboardEvent) {
  const tabs = ['preview', 'code', 'events', 'accessibility'] as const;
  let index = tabs.indexOf(tab.value);
  if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') index = (index + tabs.length - 1) % tabs.length;
  else if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = tabs.length - 1;
  else return;
  event.preventDefault();
  void selectTab(tabs[index]);
  root.value?.querySelector<HTMLButtonElement>(`#playground-tab-${tabs[index]}`)?.focus();
}
function record(event: Event) {
  if (!(event.target instanceof Element)) return;
  const tag = event.target.tagName.toLocaleLowerCase('en');
  events.value = [`${event.type} · ${tag}`, ...events.value].slice(0, 100);
}
function inspect() {
  if (!canvas.value) return;
  const candidates = [...canvas.value.querySelectorAll<HTMLElement>('button, a[href], input:not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(el => !el.hasAttribute('disabled') && el.getClientRects().length > 0);
  const labeled = (el: HTMLElement) => {
    if (el.getAttribute('aria-label')?.trim() || el.getAttribute('title')?.trim()) return true;
    if (el.getAttribute('aria-labelledby')?.split(/\s+/).some(id => document.getElementById(id)?.textContent?.trim())) return true;
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) return !!el.labels?.length;
    return !!el.textContent?.trim() || !!el.querySelector('img[alt]:not([alt=""])');
  };
  report.value = {
    focusable: candidates.length,
    unlabeled: candidates.filter(el => !labeled(el)).length,
    missingAlt: canvas.value.querySelectorAll('img:not([alt])').length,
  };
}
async function selectTab(value: typeof tab.value) {
  tab.value = value;
  if (value === 'accessibility') { await nextTick(); inspect(); }
}
async function copy(value: string) {
  try { await navigator.clipboard.writeText(value); copied.value = t('playground.copied'); }
  catch { copied.value = t('playground.copyFailed'); }
}
watch(() => props.overrides, () => { copied.value = ''; if (tab.value === 'accessibility') void nextTick(inspect); }, { deep: true });
let observer: MutationObserver | undefined;
onMounted(() => {
  document.addEventListener('fullscreenchange', fullChange); document.addEventListener('keydown', onKey);
  if (canvas.value) {
    observer = new MutationObserver(() => { if (tab.value === 'accessibility') inspect(); });
    observer.observe(canvas.value, { subtree: true, childList: true, attributes: true, characterData: true });
  }
});
onBeforeUnmount(() => { endDrag(); observer?.disconnect(); document.removeEventListener('fullscreenchange', fullChange); document.removeEventListener('keydown', onKey); });
</script>

<template>
  <div ref="root" class="playground" :class="{ 'playground--fullscreen': fallbackFull }">
    <div class="playground__toolbar">
      <div class="playground__widths" :aria-label="$t('playground.sampleWidth')">
        <Button v-for="item in [{ label: $t('playground.auto'), width: null }, { label: $t('playground.mobile390'), width: 390 }, { label: $t('playground.tablet768'), width: 768 }, { label: $t('playground.desktop1280'), width: 1280 }]" :key="item.label" size="sm" :pressed="width === item.width" @click="setWidth(item.width)">{{ item.label }}</Button>
        <label>{{ $t('playground.width') }} <input :value="customWidth" type="number" min="280" max="1600" @change="inputWidth" /> px</label>
      </div>
      <div class="playground__widths">
        <Button size="sm" :pressed="bothThemes" @click="bothThemes = !bothThemes">{{ $t('playground.lightAndDark') }}</Button>
        <Button size="sm" :aria-pressed="fullscreen" @click="toggleFullscreen">{{ fullscreen ? $t('playground.exitFullscreen') : $t('playground.fullscreen') }}</Button>
      </div>
    </div>
    <div class="playground__tabs" role="tablist" :aria-label="$t('playground.sampleTools')" @keydown="tabKey">
      <button v-for="item in [{ id: 'preview', label: $t('playground.previewTab') }, { id: 'code', label: $t('playground.codeTab') }, { id: 'events', label: $t('playground.eventsTab') }, { id: 'accessibility', label: $t('playground.accessibilityTab') }] as const" :id="`playground-tab-${item.id}`" :key="item.id" type="button" role="tab" :aria-selected="tab === item.id" :aria-controls="`playground-panel-${item.id}`" :tabindex="tab === item.id ? 0 : -1" @click="selectTab(item.id)">{{ item.label }}</button>
    </div>
    <div id="playground-panel-preview" v-show="tab === 'preview' || tab === 'accessibility'" role="tabpanel" aria-labelledby="playground-tab-preview" class="playground__scroll">
      <div ref="canvas" class="playground__canvases" @click.capture="record" @input.capture="record" @change.capture="record" @focus.capture="record">
        <div class="playground__canvas-wrap" :style="{ width: width === null ? '100%' : `${width}px` }">
          <div class="rm-theme playground__pane" :data-theme="theme" :style="paneStyle(theme)">
            <div v-if="bothThemes" class="playground__pane-label">{{ theme === 'dark' ? $t('playground.dark') : $t('playground.light') }}</div>
            <div class="detail-stage" :data-dots="appearance.dots"><Preview :entry="entry" :data-size="entry.size" :overrides="overrides" detail /></div>
          </div>
          <div class="playground__grip" role="separator" tabindex="0" :aria-label="$t('playground.resizePreview')" aria-orientation="vertical" :aria-valuemin="280" :aria-valuemax="1600" :aria-valuenow="width ?? Math.round(canvas?.clientWidth ?? 768)" @pointerdown="drag" @keydown="resizeKey"><span></span></div>
        </div>
        <div v-if="bothThemes" class="playground__canvas-wrap" :style="{ width: width === null ? '100%' : `${width}px` }">
          <div class="rm-theme playground__pane" :data-theme="theme === 'dark' ? 'light' : 'dark'" :style="paneStyle(theme === 'dark' ? 'light' : 'dark')">
            <div class="playground__pane-label">{{ theme === 'dark' ? $t('playground.light') : $t('playground.dark') }}</div>
            <div class="detail-stage" :data-dots="appearance.dots"><Preview :entry="entry" :data-size="entry.size" :overrides="overrides" detail /></div>
          </div>
        </div>
      </div>
    </div>
    <section v-show="tab === 'accessibility'" id="playground-panel-accessibility" role="tabpanel" aria-labelledby="playground-tab-accessibility" class="playground__panel" aria-live="polite">
      <h2>{{ $t('playground.accessibilityTitle') }}</h2><p>{{ $t('playground.accessibilityReport', report) }}</p>
      <p>{{ $t('playground.accessibilityNote') }}</p><Button size="sm" @click="inspect">{{ $t('playground.refreshReview') }}</Button>
    </section>
    <section v-show="tab === 'code'" id="playground-panel-code" role="tabpanel" aria-labelledby="playground-tab-code" class="playground__panel">
      <p v-if="!code.portable">{{ $t('playground.nonPortableNote') }}</p>
      <template v-for="item in [{ label: $t('playground.tagLabel'), value: code.tag }, { label: $t('playground.jsonPropsLabel'), value: code.props }, { label: $t('playground.cssTokensLabel'), value: exportAppearanceCss(appearance, theme) }, { label: $t('playground.vueComponentLabel'), value: code.vue }]" :key="item.label">
        <div v-if="item.value" class="playground__code"><div><strong>{{ item.label }}</strong><Button size="sm" @click="copy(item.value)">{{ $t('playground.copy') }}</Button></div><pre>{{ item.value }}</pre></div>
      </template><span role="status">{{ copied }}</span>
    </section>
    <section v-show="tab === 'events'" id="playground-panel-events" role="tabpanel" aria-labelledby="playground-tab-events" class="playground__panel"><div class="playground__panel-heading"><h2>{{ $t('playground.eventsTitle') }}</h2><Button size="sm" @click="events = []">{{ $t('playground.clear') }}</Button></div><p>{{ $t('playground.eventsHint') }}</p><ol><li v-for="(event, index) in events" :key="index">{{ event }}</li></ol></section>
    <Disclosure v-if="statesSupported" v-model:open="statesOpen" class="playground__states" :title="$t('playground.statesTitle')">
      <template v-if="statesOpen">
      <p>{{ $t('playground.statesHint') }}</p>
      <div class="playground__state-grid">
        <template v-if="entry.id === 'BaseButton'">
          <div v-for="state in ['normal', 'hover', 'focus', 'active', 'disabled', 'loading']" :key="state"><small>{{ $t(stateLabels[state]) }}</small><Button :class="`playground-force--${state}`" variant="primary" :disabled="state === 'disabled' || state === 'loading'" :aria-busy="state === 'loading' || undefined">{{ state === 'loading' ? $t('playground.loadingButton') : $t('playground.createProject') }}</Button></div>
          <div><small>{{ $t('playground.longText') }}</small><Button variant="primary">Crear un proyecto con nombre largo</Button></div>
        </template>
        <template v-else-if="['BaseCheckbox', 'BaseSwitch'].includes(entry.id)">
          <div v-for="state in ['normal', 'checked', 'disabled']" :key="state"><small>{{ $t(stateLabels[state]) }}</small><Preview :entry="entry" :overrides="{ ...overrides, modelValue: state !== 'normal', disabled: state === 'disabled' }" detail /></div>
        </template>
        <template v-else-if="entry.id === 'BaseSlider'">
          <div v-for="state in ['normal', 'disabled']" :key="state"><small>{{ $t(stateLabels[state]) }}</small><Preview :entry="entry" :overrides="{ ...overrides, disabled: state === 'disabled' }" detail /></div>
        </template>
        <template v-else-if="['BaseTextField', 'BasePasswordField', 'BaseTextArea'].includes(entry.id)">
          <div v-for="state in ['normal', 'focus', 'disabled', 'error']" :key="state" :class="`playground-force--${state}`"><small>{{ $t(stateLabels[state]) }}</small><Preview :entry="entry" :overrides="{ ...overrides, disabled: state === 'disabled', invalid: state === 'error' }" detail /></div>
        </template>
        <template v-else-if="['BaseEmptyState', 'BaseNotification'].includes(entry.id)"><div><small>{{ $t('playground.normal') }}</small><Preview :entry="entry" :overrides="overrides" detail /></div><div><small>{{ entry.id === 'BaseEmptyState' ? $t('playground.longText') : $t('playground.states.error') }}</small><Preview :entry="entry" :overrides="entry.id === 'BaseEmptyState' ? { title: 'Aún no hay proyectos disponibles en este espacio' } : { tone: 'error' }" detail /></div></template>
      </div>
      <template v-for="control in variantControls" :key="control.key"><h3>{{ $t(control.label) }}</h3><div class="playground__state-grid"><div v-for="option in control.options" :key="option.value"><small>{{ $t(option.label) }}</small><Preview :entry="entry" :overrides="{ ...overrides, [control.key]: option.value }" detail /></div></div></template>
      </template>
    </Disclosure>
  </div>
</template>
