<script setup lang="ts">
import { useComponentMotion } from '../component-motion';
const componentMotion = useComponentMotion();
import { nextTick, onBeforeUnmount, onDeactivated, onMounted, ref, useId } from 'vue';
const props = defineProps<{ label: string; iconOnly?: boolean }>();
const id = useId();
const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const panel = ref<HTMLElement | null>(null);
const open = ref(false);
const nativePopover = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
const positioned = ref(false);
const position = ref({ top: '0px', left: '0px' });
async function show() {
  if (open.value) { close(true); return; }
  positioned.value = false;
  open.value = true;
  await nextTick();
  if (!open.value) return;
  panel.value?.showPopover?.();
  reposition();
  positioned.value = true;
  await nextTick();
  if (props.iconOnly && open.value) panel.value?.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex="0"]')?.focus();
}
function reposition() {
  if (!open.value) return;
  const rect = trigger.value?.getBoundingClientRect();
  const size = panel.value?.getBoundingClientRect();
  if (rect && size) position.value = {
    top: `${Math.max(8, rect.bottom + size.height + 4 <= window.innerHeight ? rect.bottom + 4 : rect.top - size.height - 4)}px`,
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - size.width - 8))}px`,
  };
}
function close(restore = false) {
  try { panel.value?.hidePopover?.(); } catch { /* Already closed or unsupported. */ }
  open.value = false;
  if (restore) void nextTick(() => trigger.value?.focus());
}
function toggle(event: Event) { if ((event as ToggleEvent).newState === 'closed') open.value = false; }
function outside(event: Event) {
  if (!open.value || root.value?.contains(event.target as Node) || panel.value?.contains(event.target as Node)) return;
  close();
  if (props.iconOnly && event.type === 'pointerdown') requestAnimationFrame(() => {
    if (!open.value && document.activeElement === document.body) trigger.value?.focus({ preventScroll: true });
  });
}
function escape(event: KeyboardEvent) { if (open.value && event.key === 'Escape' && !event.defaultPrevented && (root.value?.contains(event.target as Node) || panel.value?.contains(event.target as Node))) { event.preventDefault(); if (props.iconOnly) event.stopPropagation(); close(true); } }
onMounted(() => { document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape, true); window.addEventListener('resize', reposition); document.addEventListener('scroll', reposition, true); document.addEventListener('focusin', outside); });
onDeactivated(() => close());
onBeforeUnmount(() => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape, true); window.removeEventListener('resize', reposition); document.removeEventListener('scroll', reposition, true); document.removeEventListener('focusin', outside); });
</script>
<template>
  <span ref="root" class="rm-popover">
    <button ref="trigger" class="rm-control" :class="{ 'rm-popover__icon-trigger': iconOnly }" type="button" :aria-label="iconOnly ? label : undefined" :aria-expanded="open" :aria-controls="open ? id : undefined" @click="show"><slot name="trigger">{{ label }}</slot></button>
    <Teleport to="body" :disabled="!iconOnly || nativePopover">
    <div v-if="open" :id="id" ref="panel" :popover="iconOnly ? 'manual' : 'auto'" class="rm-popover__panel" :class="{ 'rm-popover__panel--settings': iconOnly }" :data-rm-motion="componentMotion" :style="{ ...position, visibility: positioned ? undefined : 'hidden' }" @toggle="toggle"><slot /></div>
    </Teleport>
  </span>
</template>
