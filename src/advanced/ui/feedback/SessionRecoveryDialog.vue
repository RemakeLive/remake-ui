<script setup lang="ts">
import { computed, nextTick, useId, useTemplateRef, watch } from 'vue';
import BaseButton from '../../../Button.vue';
import { useUiLocale } from '../../locale';
import BaseDialog from '../dialog/BaseDialog.vue';
import type { SessionRecoveryState } from './feedback-types';

const props = withDefaults(defineProps<{
  state?: SessionRecoveryState;
  busy?: boolean;
  title?: string;
  message?: string;
  retryLabel?: string;
  pairLabel?: string;
}>(), { state: 'unavailable' });

// Session state, authentication and navigation belong to the host application.
const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{ retry: []; pair: [] }>();
const { t } = useUiLocale();
const descriptionId = useId();
const statusId = useId();
const expired = computed(() => props.state === 'expired');
const actions = computed(() => {
  const pair = { key: 'pair', label: props.pairLabel ?? t('sessionRecoveryDialog.pair'), run: () => emit('pair') };
  const retry = { key: 'retry', label: props.retryLabel ?? t('sessionRecoveryDialog.retry'), run: () => emit('retry') };
  return expired.value ? [pair, retry] : [retry, pair];
});
const status = useTemplateRef('status');
let lastAction: HTMLButtonElement | undefined;

function rememberAction(event: FocusEvent): void {
  lastAction = event.currentTarget as HTMLButtonElement;
}

// Reordering keyed buttons can detach the focused action during the patch.
watch(expired, () => {
  const action = lastAction;
  if (!action || action.ownerDocument.activeElement !== action) return;
  void nextTick(() => {
    const doc = action.ownerDocument;
    if (open.value && !props.busy && doc.activeElement === doc.body) action.focus();
  });
});

// Browsers move focus to the page body when the active button becomes disabled.
watch([open, () => props.busy], ([visible, busy]) => {
  if (!visible) lastAction = undefined;
  const hint = status.value;
  if (!lastAction || !hint) return;
  if (busy && hint.ownerDocument.activeElement === lastAction) hint.focus();
  else if (!busy) {
    void nextTick(() => {
      if (hint.ownerDocument.activeElement === hint) lastAction?.focus();
    });
  }
});
</script>

<template>
  <BaseDialog
    v-model:open="open"
    class="rm-session-recovery"
    :title="title ?? t(expired ? 'sessionRecoveryDialog.expiredTitle' : 'sessionRecoveryDialog.unavailableTitle')"
    :aria-describedby="open ? [descriptionId, busy && statusId].filter(Boolean).join(' ') : undefined"
    :width="440"
  >
    <p :id="descriptionId" class="rm-session-recovery__message">
      {{ message ?? t(expired ? 'sessionRecoveryDialog.expiredMessage' : 'sessionRecoveryDialog.unavailableMessage') }}
    </p>
    <p ref="status" :id="statusId" class="rm-session-recovery__hint" tabindex="-1" role="status">
      {{ busy ? t('sessionRecoveryDialog.reconnecting') : '' }}
    </p>
    <template #footer>
      <BaseButton
        v-for="(action, index) in actions"
        :key="action.key"
        :variant="index === 0 ? 'primary' : 'default'"
        :disabled="busy"
        @focus="rememberAction"
        @click="action.run"
      >
        {{ action.label }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>
