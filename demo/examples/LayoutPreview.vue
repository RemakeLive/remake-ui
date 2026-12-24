<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { Button } from '../../src';
import IconFolder from '@icons/icons/IconFolder.vue';
import type { CatalogEntry } from '../catalog';

const props = defineProps<{ entry: CatalogEntry }>();
const root = ref<HTMLElement | null>(null);
const width = ref(0);
const narrow = computed(() => width.value < 460);
const compactEditor = computed(() => width.value < 720);
const splitSize = ref(180);
const masterWidth = ref(180);
const editorLeft = ref(180);
const editorRight = ref(280);
const splitMin = computed(() => Math.min(96, Math.floor(Math.max(0, width.value - 14) / 2)));
const splitMax = computed(() => Math.max(splitMin.value, width.value - 14 - splitMin.value));
const masterMax = computed(() => Math.max(150, Math.min(320, width.value - 252)));
const editorTab = ref<'files' | 'canvas' | 'properties'>('canvas');
const editorTabs = [{ id: 'files', label: 'Archivos' }, { id: 'canvas', label: 'Lienzo' }, { id: 'properties', label: 'Propiedades' }] as const;
const tabList = ref<HTMLElement | null>(null);
const panelId = useId();
const showDetail = ref(false);
const dirty = ref(true);
const canUndo = ref(true);
const canRedo = ref(false);
const selectedIndex = ref(0);
const layer = ref('Portada');
const projects = [
  { name: 'Campaña de verano', count: '8 archivos', description: 'Una colección visual para compartir la próxima campaña.', updated: 'Hoy, 10:42', color: 'var(--color-chart-4)' },
  { name: 'Estudio de marca', count: '12 archivos', description: 'Identidad y recursos para construir una marca coherente.', updated: 'Ayer, 16:20', color: 'var(--color-chart-2)' },
  { name: 'Comunidad', count: '4 archivos', description: 'Ideas y piezas para conectar con la comunidad.', updated: 'Hace 3 días', color: 'var(--color-chart-5)' },
];
const selected = computed(() => projects[selectedIndex.value]);
let resizeObserver: ResizeObserver | undefined;
let mutationObserver: MutationObserver | undefined;
let initialized = false;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
watch(width, value => {
  if (!value) return;
  if (!initialized) {
    splitSize.value = clamp(Math.round(value * .42), splitMin.value, splitMax.value);
    masterWidth.value = clamp(Math.round(value * .34), 150, masterMax.value);
    initialized = true;
  } else {
    splitSize.value = clamp(splitSize.value, splitMin.value, splitMax.value);
    masterWidth.value = clamp(masterWidth.value, 150, masterMax.value);
  }
});
function syncEditorWidths() {
  const separators = root.value?.querySelectorAll('.editor-workspace__separator');
  if (separators?.length !== 2) return;
  editorLeft.value = Number(separators[0].getAttribute('aria-valuenow')) || 180;
  editorRight.value = Number(separators[1].getAttribute('aria-valuenow')) || 280;
}
function undo() { canUndo.value = false; canRedo.value = true; dirty.value = true; }
function redo() { canUndo.value = true; canRedo.value = false; dirty.value = true; }
function edit() { dirty.value = true; canUndo.value = true; canRedo.value = false; }
function clean() { dirty.value = false; canUndo.value = false; canRedo.value = false; }
function selectProject(index: number) { selectedIndex.value = index; showDetail.value = true; }
function moveTab(event: KeyboardEvent) {
  const current = editorTabs.findIndex(tab => tab.id === editorTab.value);
  const next = event.key === 'ArrowRight' ? (current + 1) % editorTabs.length
    : event.key === 'ArrowLeft' ? (current + editorTabs.length - 1) % editorTabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? editorTabs.length - 1 : -1;
  if (next < 0) return;
  event.preventDefault();
  editorTab.value = editorTabs[next].id;
  void nextTick(() => tabList.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus());
}
onMounted(() => {
  if (!root.value) return;
  resizeObserver = new ResizeObserver(entries => { width.value = entries[0]?.contentRect.width ?? 0; });
  resizeObserver.observe(root.value);
  if (props.entry.id === 'EditorWorkspace') {
    mutationObserver = new MutationObserver(syncEditorWidths);
    mutationObserver.observe(root.value, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-valuenow'] });
  }
});
onBeforeUnmount(() => { resizeObserver?.disconnect(); mutationObserver?.disconnect(); });
</script>

<template>
  <div ref="root" class="layout-demo" :class="`layout-demo--${entry.id}`" :style="{ '--editor-left': `${editorLeft}px`, '--editor-right': `${editorRight}px` }">
    <component
      :is="entry.component"
      v-if="entry.id === 'EditorDocumentBar'"
      :dirty="dirty" :can-undo="canUndo" :can-redo="canRedo"
      dirty-label="Sin guardar" undo-label="Deshacer" redo-label="Rehacer" discard-label="Descartar" save-label="Guardar"
      @undo="undo" @redo="redo" @discard="clean" @save="clean"
    >
      <template #document><span class="layout-demo__document"><IconFolder :size="16" /> Portada de campaña</span></template>
      <template #actions><Button size="sm" @click="edit">Editar</Button></template>
    </component>
    <div v-else-if="entry.id === 'EditorHistoryControls'" class="layout-demo__history">
      <component :is="entry.component" :can-undo="canUndo" :can-redo="canRedo" undo-label="Deshacer" redo-label="Rehacer" @undo="undo" @redo="redo" />
      <span>{{ canUndo ? 'Cambios disponibles' : 'Cambio deshecho' }}</span>
    </div>
    <component v-else-if="entry.id === 'BaseSplitter'" :is="entry.component" v-model:size="splitSize" :min="splitMin" :max="splitMax">
      <template #start><div class="split-panel split-panel--start"><strong>Archivos</strong><span>{{ splitSize }} px</span></div></template>
      <template #end><div class="split-panel split-panel--end"><strong>Vista previa</strong><span>Arrastra para ajustar</span></div></template>
    </component>
    <component
      :is="entry.component" v-else-if="entry.id === 'MasterDetailLayout'"
      v-model:size="masterWidth" :narrow="narrow" :detail-open="showDetail" back-label="Volver"
      :detail-title="selected.name" :min="150" :max="masterMax" @back="showDetail = false"
    >
      <template #master>
        <div class="project-list"><p class="layout-demo__eyebrow">PROYECTOS <span>03</span></p>
          <button v-for="(project, index) in projects" :key="project.name" type="button" class="project-list__item" :class="{ 'project-list__item--selected': selectedIndex === index }" :aria-pressed="selectedIndex === index" @click="selectProject(index)">
            <span class="project-list__icon" :style="{ color: project.color }"><IconFolder :size="17" /></span>
            <span><strong>{{ project.name }}</strong><small>{{ project.count }}</small></span>
          </button>
        </div>
      </template>
      <template #detail>
        <div class="project-detail"><p class="layout-demo__eyebrow">DETALLES DEL PROYECTO</p><h3>{{ selected.name }}</h3><p>{{ selected.description }}</p><span class="project-detail__status">● &nbsp; Activo</span>
          <div class="project-detail__meta"><span>ARCHIVOS <strong>{{ selected.count }}</strong></span><span>ACTUALIZADO <strong>{{ selected.updated }}</strong></span></div>
        </div>
      </template>
    </component>
    <template v-else-if="entry.id === 'EditorWorkspace'">
      <div v-if="compactEditor" ref="tabList" class="editor-tabs" role="tablist" aria-label="Paneles del editor" @keydown="moveTab">
        <button v-for="tab in editorTabs" :id="`${panelId}-${tab.id}`" :key="tab.id" type="button" role="tab" :tabindex="editorTab === tab.id ? 0 : -1" :aria-selected="editorTab === tab.id" :aria-controls="panelId" @click="editorTab = tab.id">{{ tab.label }}</button>
      </div>
      <component
        :is="entry.component" storage-key="remake-ui-gallery-editor" storage-prefix="tiktools.editor-workspace" sidebar-resize-label="Redimensionar archivos" inspector-resize-label="Redimensionar propiedades"
        :initial-left-width="180" :initial-right-width="280"
        :sidebar-open="!compactEditor || editorTab === 'files'" :center-open="!compactEditor || editorTab === 'canvas'" :inspector-open="!compactEditor || editorTab === 'properties'"
        :id="compactEditor ? panelId : undefined" :role="compactEditor ? 'tabpanel' : undefined" :aria-labelledby="compactEditor ? `${panelId}-${editorTab}` : undefined"
        :class="{ 'layout-editor--compact': compactEditor }"
      >
        <template #sidebar>
          <div class="editor-side"><p class="layout-demo__eyebrow">ARCHIVOS <span>＋</span></p><strong>Campaña de verano</strong><p class="editor-side__caption">CAPAS</p>
            <button v-for="name in ['Portada', 'Título', 'Fondo']" :key="name" type="button" :class="{ active: layer === name }" @click="layer = name"><span>◇</span> {{ name }}</button>
          </div>
        </template>
        <template #canvas>
          <div class="editor-canvas"><div class="editor-art"><span>CAMPAÑA / 01</span><strong>Crea algo<br />extraordinario.</strong><i>✳</i><small>REMAKE STUDIO</small></div></div>
        </template>
        <template #inspector>
          <div class="editor-properties"><p class="layout-demo__eyebrow">PROPIEDADES</p><strong>{{ layer }}</strong><p>Personaliza los detalles de tu diseño.</p>
            <dl><div><dt>Posición</dt><dd>120 × 80</dd></div><div><dt>Tamaño</dt><dd>840 × 520</dd></div><div><dt>Opacidad</dt><dd>100 %</dd></div></dl>
          </div>
        </template>
      </component>
    </template>
  </div>
</template>

<style scoped>
.layout-demo { width: 100%; min-width: 0; color: var(--color-text); font-size: 12px; }
.layout-demo :deep(.editor-document-bar) { width: 100%; align-items: center; flex-wrap: wrap; padding: var(--space-4); border-radius: var(--radius-md); }
.layout-demo :deep(.editor-document-bar__document) { flex: 1 1 180px; align-items: center; flex-wrap: wrap; }
.layout-demo :deep(.editor-document-bar__actions) { flex: 0 1 auto; flex-wrap: wrap; margin-left: auto; }
.layout-demo :deep(.editor-document-bar__dirty) { font-size: 12px; }
.layout-demo :deep(.editor-document-bar__dirty::before) { content: none; }
.layout-demo :deep(.editor-document-bar .base-button__label) { display: inline; }
.layout-demo__document { display: inline-flex; align-items: center; gap: var(--space-3); min-width: 0; font-size: 12px; font-weight: 600; }
.layout-demo__document svg { color: var(--color-text-accent); flex: none; }
.layout-demo__history { display: flex; align-items: center; justify-content: center; gap: var(--space-4); }
.layout-demo__history span { margin-left: var(--space-2); color: var(--color-text-muted); }
.layout-demo :deep(.base-splitter) { width: 100%; min-height: 180px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); }
.layout-demo :deep(.base-splitter__handle) { position: relative; width: 12px; background: var(--color-bg-control); }
.layout-demo :deep(.base-splitter__handle::after) { position: absolute; top: 50%; left: 4px; width: 4px; height: 24px; border-radius: min(var(--radius-sm), 2px); background: var(--color-text-subtle); content: ''; transform: translateY(-50%); }
.layout-demo :deep(.base-splitter__handle:focus-visible) { outline: 2px solid var(--color-border-focus); outline-offset: -2px; }
.split-panel { display: flex; flex: 1; flex-direction: column; justify-content: center; gap: var(--space-4); min-width: 0; padding: var(--space-6) var(--space-4); overflow-wrap: anywhere; }
.split-panel strong { font-size: 13px; }.split-panel span { color: var(--color-text-muted); line-height: 1.4; }
.split-panel--start { border-radius: var(--radius-md) 0 0 var(--radius-md); background: color-mix(in srgb, var(--color-text-accent) 9%, var(--color-bg-panel)); }
.split-panel--end { border-radius: 0 var(--radius-md) var(--radius-md) 0; background: color-mix(in srgb, var(--color-success) 6%, var(--color-bg-panel)); }
.layout-demo__eyebrow { display: flex; justify-content: space-between; margin: 0 0 var(--space-5); color: var(--color-text-muted); font: 10px var(--font-family-mono); letter-spacing: .06em; }
.project-list { width: 100%; padding: var(--space-5) var(--space-4); }
.project-list__item { display: flex; align-items: center; gap: var(--space-4); width: 100%; min-width: 0; padding: var(--space-4); border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text); text-align: left; cursor: pointer; }
.project-list__item:hover { background: var(--color-bg-hover); }
.project-list__item--selected { background: color-mix(in srgb, var(--color-text-accent) 15%, var(--color-bg-panel)); }
.project-list__item--selected strong { color: var(--color-text-accent); }
.project-list__item:focus-visible, .editor-side button:focus-visible, .editor-tabs button:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: -2px; }
.project-list__icon { display: grid; flex: none; place-items: center; width: 30px; height: 30px; border-radius: var(--radius-sm); background: color-mix(in srgb, currentColor 12%, transparent); }
.project-list__item strong, .project-list__item small { display: block; overflow-wrap: anywhere; font-size: 12px; line-height: 1.35; }
.project-list__item small { margin-top: 3px; color: var(--color-text-muted); }
.project-detail { padding: var(--space-6); }
.project-detail h3 { margin: 0 0 8px; font-size: 16px; line-height: 1.3; }
.project-detail > p:not(.layout-demo__eyebrow) { max-width: 400px; margin: 0; color: var(--color-text-muted); line-height: 1.5; }
.project-detail__status { display: inline-block; margin-top: var(--space-5); padding: var(--space-2) var(--space-4); border-radius: var(--radius-lg); background: color-mix(in srgb, var(--color-text-success) 12%, transparent); color: var(--color-text-success); }
.project-detail__meta { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 18px; color: var(--color-text-muted); font: 10px var(--font-family-mono); }
.project-detail__meta strong { display: block; margin-top: 5px; color: var(--color-text); font: 12px var(--font-family); }
.editor-tabs { display: flex; gap: var(--space-1); margin-bottom: var(--space-4); padding: var(--space-2); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); }
.editor-tabs button { flex: 1; min-width: 0; min-height: var(--control-height-sm); padding: var(--space-2) var(--space-3); border: 0; border-radius: var(--radius-sm); background: none; color: var(--color-text-muted); font-size: 12px; cursor: pointer; }
.editor-tabs button[aria-selected='true'] { background: var(--color-bg-selected); color: var(--color-text-on-accent); }
.layout-demo :deep(.editor-workspace) { display: grid; grid-template-columns: minmax(180px, min(var(--editor-left), calc(180px + (100% - 696px) / 2))) 8px minmax(220px, 1fr) 8px minmax(280px, min(var(--editor-right), calc(280px + (100% - 696px) / 2))) !important; min-height: 250px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-bg-panel); }
.layout-demo :deep(.editor-workspace.layout-editor--compact) { display: block; grid-template-columns: none !important; }
.layout-demo :deep(.layout-editor--compact .editor-workspace__separator) { display: none; }
.layout-demo :deep(.editor-workspace__separator) { display: block; background: var(--color-bg-control); }
.layout-demo :deep(.editor-workspace__separator::after) { background: var(--color-border-strong); }
.editor-side, .editor-properties { height: 100%; padding: var(--space-5); }
.editor-side > strong, .editor-properties > strong { font-size: 12px; }
.editor-side__caption { margin: 19px 0 6px; color: var(--color-text-muted); font-size: 10px; }
.editor-side button { display: block; width: 100%; min-height: var(--control-height-sm); padding: var(--space-3); border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text); text-align: left; font-size: 12px; cursor: pointer; }
.editor-side button.active { background: color-mix(in srgb, var(--color-text-accent) 15%, var(--color-bg-panel)); color: var(--color-text-accent); }
.editor-side button span { margin-right: 4px; color: var(--color-text-accent); }
.editor-canvas { display: grid; place-items: center; min-height: 250px; padding: var(--space-6); background: var(--color-bg-app); }
.layout-editor--compact .editor-canvas { border-radius: var(--radius-md); }
.editor-art { position: relative; display: flex; flex-direction: column; justify-content: space-between; width: min(100%, 250px); min-height: 190px; padding: 16px; overflow: hidden; background: var(--color-accent); color: var(--color-text-on-accent); }
.editor-art span, .editor-art small { font: 9px var(--font-family-mono); letter-spacing: .08em; overflow-wrap: anywhere; }.editor-art strong { position: relative; z-index: 1; max-width: 100%; font-size: clamp(14px, 6cqw, 19px); line-height: 1.15; overflow-wrap: anywhere; }.editor-art i { position: absolute; right: 10px; bottom: 18px; color: color-mix(in srgb, var(--color-text-on-accent) 75%, transparent); font-size: 60px; font-style: normal; }
.editor-properties > p:not(.layout-demo__eyebrow) { color: var(--color-text-muted); line-height: 1.4; }
.editor-properties dl { margin: var(--space-6) 0 0; }.editor-properties dl div { display: flex; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) 0; border-top: 1px solid var(--color-border-subtle); }.editor-properties dt { color: var(--color-text-muted); }.editor-properties dd { margin: 0; }
</style>
