<script setup lang="ts">
import { nextTick, ref } from 'vue';
import IconSearch from '../../packages/icons/icons/IconSearch.vue';
import IconChevronDown from '../../packages/icons/icons/IconChevronDown.vue';
import IconChevronRight from '../../packages/icons/icons/IconChevronRight.vue';
import IconCheck from '../../packages/icons/icons/IconCheck.vue';
import type { TutorialSceneRow } from './types';

defineProps<{ rows: readonly TutorialSceneRow[]; advanceLabel?: string }>();
const emit = defineEmits<{ advance: [] }>();
const scene = ref<HTMLElement>();

// Only the highlighted example is actionable. It advances the lesson, never a form.
function advance(event: MouseEvent) {
  const focused = event.currentTarget === document.activeElement;
  emit('advance');
  if (focused) void nextTick(() => scene.value?.querySelector('button')?.focus({ preventScroll: true }));
}
</script>

<template>
  <div ref="scene" class="rm-guide-scene">
    <div v-for="(row, index) in rows" :key="index" class="rm-guide-scene__row"
      :data-kind="row.kind" :data-active="row.active || undefined">
      <span v-if="row.label" class="rm-guide-scene__label">{{ row.label }}</span>
      <span class="rm-guide-scene__control">
        <IconSearch v-if="row.kind === 'search'" aria-hidden="true" />
        <span v-if="row.kind === 'toggle'" class="rm-guide-scene__switch" aria-hidden="true" />
        <IconCheck v-if="row.kind === 'check' || row.kind === 'success'" aria-hidden="true" />
        <span>{{ row.value }}</span>
        <IconChevronDown v-if="row.kind === 'select'" aria-hidden="true" />
        <svg v-if="row.kind === 'chart'" viewBox="0 0 100 24" aria-hidden="true">
          <path d="M2 22V16 M14 22V12 M26 22V18 M38 22V8 M50 22V12 M62 22V4 M74 22V8 M86 22V2 M98 22V6" />
        </svg>
      </span>
      <button v-if="row.active && advanceLabel" type="button"
        :aria-label="[row.label, row.value, advanceLabel].filter(Boolean).join(' · ')"
        @click="advance"><IconChevronRight aria-hidden="true" /></button>
    </div>
  </div>
</template>
