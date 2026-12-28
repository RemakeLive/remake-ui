<script setup lang="ts">
import { computed, onScopeDispose, ref, useId, watch } from 'vue';
import { chartColor, chartScale, chartValueFormatter, finite, height, lineGeometry, numberFormatter, width } from './geometry';
import type { MetricItem } from './types';

const props = withDefaults(defineProps<{
  items: readonly MetricItem[];
  label?: string;
  locale?: string;
  formatValue?: (value: number) => string;
  compareLabel?: string;
  averageLabel?: string;
  peakLabel?: string;
  newLabel?: string;
  /** Single-column rows with a floating trend preview for narrow sidebars. */
  compact?: boolean;
}>(), {
  label: 'Metrics',
  compareLabel: 'Previous',
  averageLabel: 'Average',
  peakLabel: 'Peak',
  newLabel: 'New',
});

const id = useId();
const preview = ref<number | null>(null);
const pinned = ref<number | null>(null);
const strip = ref<HTMLElement | null>(null);
const format = computed(() => props.formatValue ?? chartValueFormatter(props.locale));
const percent = computed(() => numberFormatter(props.locale, {
  style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1,
}));
const cards = computed(() => props.items.map(({ label, value, previous, color, values = [], delta, summary }, i) => {
  const samples = values.filter(finite);
  const peak = samples.reduce((max, v) => Math.max(max, v), -Infinity);
  const scale = samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  const average = scale ? samples.reduce((sum, v) => sum + v / scale, 0) / samples.length * scale : 0;
  const { y } = chartScale([values], values.length);
  const chart = samples.length ? lineGeometry(values, values.length, y) : null;
  const reference = finite(previous) && finite(value);
  const ratio = reference && previous !== 0 ? value / Math.abs(previous) - Math.sign(previous) : null;
  const current = finite(value) ? format.value(value) : '—';
  const baseline = finite(previous) ? format.value(previous) : null;
  const change = delta?.text ?? (finite(ratio) ? percent.value(ratio) : reference && previous === 0 && value !== 0 ? props.newLabel : '');
  return {
    label,
    value: current,
    color: color ?? chartColor(i),
    previous: baseline,
    change,
    accessibleName: chart ? [
      label, current, change, baseline !== null ? props.compareLabel + ' ' + baseline : '',
    ].filter(Boolean).join(', ') : undefined,
    direction: delta?.direction ?? (reference ? Math.sign(value - previous) : 0),
    chart,
    peak: summary?.peak ?? (chart ? format.value(peak) : ''),
    average: summary?.average ?? (chart ? format.value(average) : ''),
  };
}));

// An index may be reused for a different metric or lose its samples after a refresh.
watch(cards, (next, previous) => {
  const stale = (index: number | null) => index !== null
    && (!next[index]?.chart || next[index].label !== previous[index]?.label);
  if (stale(pinned.value)) pinned.value = null;
  if (stale(preview.value)) preview.value = pinned.value;
});

function toggle(i: number) {
  cancelHover();
  pinned.value = pinned.value === i ? null : i;
  preview.value = pinned.value;
}

let hoverTimer: ReturnType<typeof setTimeout> | undefined;
function cancelHover() {
  clearTimeout(hoverTimer);
  hoverTimer = undefined;
}
onScopeDispose(cancelHover);

function enter(i: number, event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !cards.value[i]?.chart) return;
  cancelHover();
  if (!props.compact) preview.value = i;
  else {
    const label = cards.value[i].label;
    hoverTimer = setTimeout(() => {
      if (cards.value[i]?.chart && cards.value[i].label === label) preview.value = i;
    }, 250);
  }
}

function leave(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return;
  cancelHover();
  preview.value = pinned.value;
}

function close() {
  cancelHover();
  pinned.value = null;
  preview.value = null;
}

// A hover preview can be open even when focus is elsewhere.
watch([preview, () => props.compact], ([active, compact], _, onCleanup) => {
  const doc = strip.value?.ownerDocument;
  if (active === null || !doc) return;
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') close();
  }
  function outside(event: PointerEvent) {
    if (strip.value && !event.composedPath().includes(strip.value)) close();
  }
  doc.addEventListener('keydown', escape);
  if (compact) doc.addEventListener('pointerdown', outside);
  onCleanup(() => {
    doc.removeEventListener('keydown', escape);
    doc.removeEventListener('pointerdown', outside);
  });
});
</script>

<template>
  <div ref="strip" class="rm-metrics" :class="{ 'rm-metrics--compact': compact }" role="list" :aria-label="label">
    <div v-for="(card, i) in cards" :key="i" role="listitem">
      <component
        :is="card.chart ? 'button' : 'div'" :type="card.chart ? 'button' : undefined"
        class="rm-metrics__card" :style="{ '--metric-color': card.color }"
        :aria-pressed="card.chart ? pinned === i : undefined"
        :aria-expanded="card.chart ? preview === i : undefined"
        :aria-controls="card.chart ? `${id}-stats-${i}` : undefined"
        :aria-describedby="card.chart && preview === i ? `${id}-stats-${i}` : undefined"
        :aria-label="card.accessibleName"
        @pointerenter="enter(i, $event)"
        @pointerleave="leave"
        @focus="cancelHover(); preview = i"
        @blur="close"
        @click="card.chart && toggle(i)"
        @keydown.esc="close"
      >
        <span class="rm-metrics__label">
          <slot name="icon" :index="i" :item="items[i]"><span class="rm-chart__swatch" /></slot>
          {{ card.label }}
        </span>
        <span class="rm-metrics__value">
          <strong>{{ card.value }}</strong>
          <span v-if="card.change" class="rm-metrics__change" :title="compareLabel" :data-direction="card.direction">{{ card.change }}</span>
        </span>
        <span v-if="!compact && card.previous !== null" class="rm-metrics__reference">{{ compareLabel }} · {{ card.previous }}</span>
        <span v-else-if="compact && !card.chart && card.previous !== null" class="rm-metrics__sr">{{ compareLabel }} {{ card.previous }}</span>
        <span v-if="card.chart" v-show="!compact || preview === i" class="rm-metrics__preview">
          <svg v-show="compact || preview !== i" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none" aria-hidden="true">
            <path class="rm-chart__line" :d="card.chart.path" />
            <path class="rm-chart__dots" :d="card.chart.dots" />
          </svg>
          <span v-show="preview === i" :id="`${id}-stats-${i}`" class="rm-metrics__stats">
            <span>{{ averageLabel }} <b>{{ card.average }}</b></span>
            <span>{{ peakLabel }} <b>{{ card.peak }}</b></span>
          </span>
        </span>
      </component>
    </div>
  </div>
</template>
