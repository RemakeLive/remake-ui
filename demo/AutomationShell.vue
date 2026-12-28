<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { IconButton, Panel, Table } from '../src/advanced';
import {
  IconChart, IconChat, IconChevronDown, IconChevronRight, IconCoins, IconFlow, IconGear,
  IconLayers, IconLink, IconMenu, IconPlay, IconPlus, IconPuzzle, IconRows, IconUser, IconZap,
} from '../packages/icons/index';

defineProps<{ events: number; actions: number }>();
const shell = ref<HTMLElement | null>(null);
const rail = ref(true);
let observer: ResizeObserver | undefined;
onMounted(() => {
  if (!shell.value) return;
  let narrow = shell.value.clientWidth < 850;
  rail.value = !narrow;
  observer = new ResizeObserver(([entry]) => {
    const next = entry.contentRect.width < 850;
    if (next !== narrow) rail.value = !next;
    narrow = next;
  });
  observer.observe(shell.value);
});
onBeforeUnmount(() => observer?.disconnect());
const expanded = ref(true);
const sections = [
  { title: 'Workspace', items: [
    ['Live feed', IconChat], ['Points', IconCoins], ['Analytics', IconChart], ['Connections', IconLink],
    ['Automations', IconFlow], ['Plugins', IconPuzzle], ['Overlays', IconLayers], ['Settings', IconGear],
  ] },
  { title: 'Demo tools', items: [['Diagnostics', IconChart], ['Components', IconRows]] },
] as const;
const columns = [
  { key: 'status', label: 'Status', width: '90px' },
  { key: 'time', label: 'Time', width: '60px' },
  { key: 'event', label: 'Event' },
  { key: 'action', label: 'Action' },
  { key: 'result', label: 'Result' },
];
const runs: { id: string }[] = [];
</script>

<template>
  <div ref="shell" class="automation-shell">
    <!-- Features outside the lab are visual context, never fake links or focus stops. -->
    <div class="automation-shell__menu">
      <IconButton class="automation-shell__rail-toggle" size="sm" :label="rail ? 'Hide sidebar' : 'Show sidebar'"
        :aria-expanded="rail" @click="rail = !rail"><IconMenu /></IconButton>
      <span aria-hidden="true">File</span><span aria-hidden="true">View</span><span aria-hidden="true">Help</span>
      <span aria-hidden="true">?</span><span class="automation-shell__brand">RemakeLive Studio</span>
    </div>
    <div class="automation-shell__desk">
      <div v-if="rail" class="automation-shell__rail">
        <div v-for="section in sections" :key="section.title">
          <div class="automation-shell__heading">{{ section.title }}</div>
          <div v-for="[label, icon] in section.items" :key="label" class="automation-shell__item" :class="{ 'automation-shell__active': label === 'Automations' }">
            <component :is="icon" />{{ label }}
          </div>
        </div>
      </div>
      <div class="automation-shell__workspace">
        <div class="automation-shell__profile">
          <span class="automation-shell__help" aria-hidden="true">?</span>
          <div class="automation-shell__picker">
            <IconUser /> Profile <strong>Default</strong>
            <span><IconZap :size="12" />{{ events }}</span>
            <span><IconPlay :size="12" />{{ actions }}</span>
            <IconChevronDown />
          </div>
          <span class="automation-shell__plus" aria-hidden="true"><IconPlus /></span>
        </div>
        <div class="automation-library-host"><slot /></div>
        <Panel class="automation-shell__runs" title="Recent runs" flush :class="{ 'automation-shell__expanded': expanded }">
          <template #leading>
            <IconButton size="sm" :label="expanded ? 'Collapse recent runs' : 'Expand recent runs'"
              :aria-expanded="expanded" @click="expanded = !expanded">
              <IconChevronDown v-if="expanded" /><IconChevronRight v-else />
            </IconButton>
          </template>
          <Table v-if="expanded" :columns="columns" :rows="runs" :row-key="row => row.id">
            <template #empty>No runs yet.</template>
          </Table>
        </Panel>
      </div>
    </div>
    <div class="automation-shell__status" aria-hidden="true">
      <span class="automation-shell__note">♪</span>TikTok LIVE
      <span class="automation-shell__diagnostic">Diagnostics</span><span class="automation-shell__connect">Connect</span>
    </div>
  </div>
</template>

<style scoped>
.automation-shell {
  container-type: inline-size;
  height: var(--automation-shell-height, 745px);
  min-height: 480px;
  display: grid;
  grid-template-rows: 30px minmax(0, 1fr) 30px;
  background: var(--color-bg-app);
  color: var(--color-text);
  font: var(--font-size-md)/var(--line-height-normal) var(--font-family);
}
.automation-shell, .automation-shell * { box-sizing: border-box; }
.automation-shell__menu, .automation-shell__status, .automation-shell__rail { background: var(--color-bg-panel); }
.automation-shell__menu, .automation-shell__status, .automation-shell__profile, .automation-shell__picker, .automation-shell__picker span, .automation-shell__item { display: flex; align-items: center; }
.automation-shell__menu { border-bottom: 1px solid var(--color-border-subtle); padding: 0 4px; }
.automation-shell__menu span { padding: 0 8px; }
.automation-shell__rail-toggle { margin-right: 8px; }
.automation-shell__menu span:nth-last-child(2) { margin-left: 7px; }
.automation-shell__menu .automation-shell__brand { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-left: auto; color: var(--color-text-subtle); font-size: 12px; }
.automation-shell__desk { display: flex; min-width: 0; }
.automation-shell__rail { flex: 0 0 208px; padding: 6px 4px; border-right: 1px solid var(--color-border-subtle); overflow: auto; }
.automation-shell__rail > div + div { margin-top: 8px; }
.automation-shell__heading { padding: 4px 6px; text-transform: uppercase; font-size: 11px; letter-spacing: .03em; line-height: 15px; color: var(--color-text-subtle); font-weight: 600; }
.automation-shell__item { height: 32px; padding: 0 8px; gap: 8px; border: 1px solid transparent; border-radius: 3px; color: var(--color-text-muted); }
.automation-shell__item + .automation-shell__item { margin-top: 2px; }
.automation-shell__active, .automation-shell__connect { background: var(--color-accent); border: 1px solid var(--color-border-selected); color: var(--color-text-on-accent); }
.automation-shell__workspace { flex: 1; display: grid; grid-template-rows: 26px minmax(0, 1fr) auto; padding: 8px; gap: 8px; min-width: 0; }
.automation-shell__profile { gap: 8px; }
.automation-shell__help { width: 22px; text-align: center; }
.automation-shell__picker, .automation-shell__plus { background: var(--color-bg-control); border: 1px solid var(--color-border); height: 26px; border-radius: 3px; }
.automation-shell__picker { padding: 0 8px; gap: 6px; color: var(--color-text-muted); }
.automation-shell__picker strong { color: var(--color-text); font-weight: 600; }
.automation-shell__picker span { gap: 2px; font-size: 12px; }
.automation-shell__plus { position: relative; margin-left: 17px; display: grid; place-items: center; width: 26px; }
.automation-shell__plus::before { content: ''; position: absolute; left: -14px; height: 22px; border-left: 1px solid var(--color-border); }
.automation-library-host { min-width: 0; min-height: 0; }
.automation-shell__runs.automation-shell__expanded { height: 214px; }
.automation-shell :deep(.base-table__table) { font-size: inherit; }
.automation-shell__runs :deep(.base-table__empty) { color: var(--color-text-subtle); }
.automation-shell__status { border-top: 1px solid var(--color-border-subtle); padding: 0 8px 0 17px; gap: 4px; font-size: 12px; }
.automation-shell__note { text-align: center; border-radius: 50%; width: 16px; height: 16px; color: var(--color-text-muted); background: var(--color-bg-control); }
.automation-shell__diagnostic { font-size: 13px; margin-left: auto; padding: 4px 12px; margin-right: 8px; border-radius: 3px; border: 1px solid var(--color-border); }
.automation-shell__connect { padding: 1px 8px; border-radius: 3px; }
@container (width < 850px) {
  .automation-shell__desk { flex-direction: column; }
  .automation-shell__rail { flex: 0 0 146px; border-right: none; border-bottom: 1px solid var(--color-border-subtle); }
  .automation-shell__rail > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(138px, 1fr)); }
  .automation-shell__heading { grid-column: 1 / -1; }
  .automation-shell__workspace { min-height: 0; }
  .automation-shell__runs.automation-shell__expanded { height: 146px; }
}
@container (width < 480px) {
  .automation-shell__runs :deep(:is(col, th):last-child), .automation-shell__diagnostic { display: none; }
  .automation-shell__connect { margin-left: auto; }
}
</style>
