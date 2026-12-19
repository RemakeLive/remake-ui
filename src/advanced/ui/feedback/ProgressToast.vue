<script setup lang="ts">
import { computed, useId } from 'vue';
import IconClose from '../../../../packages/icons/icons/IconClose.vue';
import { cachedNumberFormat } from '../../lib/intl';
import { useUiLocale } from '../../locale';
import BaseIconButton from '../button/BaseIconButton.vue';
import type { ProgressToastState } from './feedback-types';

const props = withDefaults(defineProps<{
  label: string;
  message?: string;
  state?: ProgressToastState;
  /** Localized phase name when multiple steps share the same progress state. */
  stateLabel?: string;
  /** Fraction from 0 to 1. Omit it for an indeterminate running task. */
  progress?: number;
  dismissible?: boolean;
}>(), { state: 'running', dismissible: true });

const emit = defineEmits<{ dismiss: [] }>();
const { locale, t } = useUiLocale();
const labelId = useId();
const percent = computed(() => {
  if (props.state === 'success') return 100;
  if (props.progress === undefined || !Number.isFinite(props.progress)) return undefined;
  // Do not imply completion when a fractional update merely rounds up to 100.
  if (props.progress >= 1) return 100;
  return Math.min(99, Math.round(Math.max(0, props.progress) * 100));
});
const display = computed(() => percent.value === undefined
  ? undefined
  : cachedNumberFormat(locale.value, { style: 'percent' }).format(percent.value / 100));
</script>

<template>
  <aside class="rm-progress-toast" :class="`rm-progress-toast--${state}`">
    <div class="rm-progress-toast__content" role="status" aria-atomic="true">
      <div class="rm-progress-toast__heading">
        <strong :id="labelId">{{ label }}</strong>
        <span class="rm-progress-toast__state">{{ stateLabel ?? t(`progressToast.${state}`) }}</span>
        <span v-if="display" class="rm-progress-toast__percent" aria-hidden="true">{{ display }}</span>
      </div>
      <p v-if="message" class="rm-progress-toast__message">{{ message }}</p>
    </div>
    <BaseIconButton v-if="dismissible" :label="t('common.close')" size="sm" @click="emit('dismiss')">
      <IconClose />
    </BaseIconButton>
    <div
      v-if="state === 'running' || percent !== undefined"
      class="rm-progress-toast__track"
      role="progressbar"
      :aria-labelledby="labelId"
      :aria-valuenow="percent"
      :aria-valuetext="display"
    >
      <div class="rm-progress-toast__bar" :style="percent === undefined ? undefined : { width: `${percent}%` }" />
    </div>
  </aside>
</template>
