<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge, Button, ComboBox, Slider } from '../src';
import { studioDemo } from './tutorials/screen';

const props = defineProps<{ theme: 'dark' | 'light' }>();
const { t, locale } = useI18n();
const scenarios = {
  feed: ['ActivityFeed', 'EventCard', 'InspectorPanel', 'ProfileHeader'],
  analytics: ['DateRangePresets', 'AdaptiveDataTable'],
  points: ['AdaptiveDataTable', 'DataFilterBar'],
  automation: ['MetricGroup', 'CatalogRow', 'ConditionBuilder', 'BaseSearchSelect', 'EditorActions', 'AdaptiveHeader'],
  plugins: ['CatalogRow', 'TaskProgress'],
  connection: ['ConnectionStatus', 'StatusBar'],
  settings: ['WorkspaceLayout', 'WorkspaceNavigation'],
  overlays: ['EditorWorkspace'],
  cloud: ['ChangeReview'],
  diagnostics: ['LogViewer'],
};
type Scenario = keyof typeof scenarios;
const options = computed(() => Object.keys(scenarios).map(value => ({ value, label: t('workspace.' + value) })));
const languages = [
  { value: 'es', label: 'Español' }, { value: 'en', label: 'English' },
  { value: 'pt', label: 'Português' }, { value: 'fr', label: 'Français' },
  { value: 'ja', label: '日本語' }, { value: 'zh', label: '中文' },
];
const selected = ref<Scenario>('feed');
const language = ref(locale.value);
const width = ref(1024);
const frame = useTemplateRef<HTMLIFrameElement>('frame');
const stage = useTemplateRef<HTMLElement>('stage');
const instance = ref(crypto.randomUUID());
const actual = ref(0);
const overflow = ref<number>();
const src = computed(() => {
  const url = studioDemo();
  url.search = new URLSearchParams({ scenario: selected.value, locale: language.value,
    theme: props.theme, framed: '1', instance: instance.value }).toString();
  return url.href;
});
let observer: ResizeObserver | undefined;
let mutations: MutationObserver | undefined;
let pending = 0;
function reset() { instance.value = crypto.randomUUID(); }
function expand() {
  if (document.fullscreenEnabled) void stage.value?.requestFullscreen();
  else window.open(src.value, '_blank', 'noopener,noreferrer');
}
function clear() {
  observer?.disconnect();
  mutations?.disconnect();
  cancelAnimationFrame(pending);
  overflow.value = undefined;
}
function loaded() {
  clear();
  const iframe = frame.value;
  if (!iframe) return;
  const root = iframe.contentDocument?.documentElement;
  function measure() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      actual.value = iframe?.clientWidth ?? 0;
      if (root?.querySelector('.app-layout')) overflow.value = Math.max(0, root.scrollWidth - root.clientWidth);
    });
  }
  observer = new ResizeObserver(measure);
  observer.observe(iframe);
  if (root) {
    mutations = new MutationObserver(measure);
    mutations.observe(root, { childList: true, subtree: true });
  }
  measure();
}
watch(src, clear);
onBeforeUnmount(clear);
</script>

<template>
  <section class="screen-lab">
    <div class="screen-lab__controls">
      <ComboBox v-model="selected" :options="options" :aria-label="t('workspace.screen')" />
      <ComboBox v-model="language" :options="languages" :aria-label="t('workspace.language')" />
      <label>{{ t('workspace.width') }}
        <Slider v-model="width" :min="280" :max="1600" :step="1" />
        <output>{{ actual }} px</output>
      </label>
      <Button size="sm" @click="reset">{{ t('workspace.reset') }}</Button>
      <Button size="sm" @click="expand">{{ t('workspace.full') }}</Button>
      <a :href="src" target="_blank" rel="noopener noreferrer">{{ t('workspace.open') }} ↗</a>
    </div>
    <div class="screen-lab__links">
      <Badge v-if="overflow !== undefined" :tone="overflow ? 'warning' : 'ok'">
        {{ overflow ? t('workspace.overflow', { pixels: overflow }) : t('workspace.fits') }}
      </Badge>
      <a v-for="id in scenarios[selected]" :key="id" :href="'#/component/' + id">{{ id }}</a>
    </div>
    <div ref="stage" class="screen-lab__stage">
      <iframe ref="frame" :src="src" :title="t('workspace.' + selected)" :style="{ width: width + 'px' }" @load="loaded" />
    </div>
  </section>
</template>

<style scoped>
.screen-lab { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-4); min-width: 0; }
.screen-lab__controls, .screen-lab__links, label { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-4); }
.screen-lab__controls > .base-combo-box { width: min(100%, 12rem); }
label { min-width: 0; flex: 1 1 20rem; }
label .base-slider { min-width: 6rem; flex: 1; }
output { font-variant-numeric: tabular-nums; }
a { font-size: var(--font-size-sm); color: var(--color-text-accent); }
.screen-lab__stage { display: grid; place-items: start center; grid-template-columns: minmax(0, 1fr); background: var(--color-bg-panel); height: max(460px, 72dvh); }
iframe { height: 100%; max-width: 100%; border: 0; outline: 1px solid var(--color-border); outline-offset: -1px; }
.screen-lab__stage:fullscreen iframe { width: 100% !important; }
</style>
