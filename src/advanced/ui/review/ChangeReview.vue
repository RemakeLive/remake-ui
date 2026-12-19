<script setup lang="ts">
import { computed, reactive, useId, watch } from 'vue';
import { useUiLocale } from '../../locale';
import EmptyState from '../../../EmptyState.vue';
import TextField from '../../../fields/TextField.vue';
import IconButton from '../button/BaseIconButton.vue';
import Segmented from '../segmented/BaseSegmented.vue';
import JsonDiff from '../json/BaseJsonDiff.vue';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import IconColumns from '../../../../packages/icons/icons/IconColumns.vue';
import IconRows from '../../../../packages/icons/icons/IconRows.vue';
import IconEye from '../../../../packages/icons/icons/IconEye.vue';
import IconEyeOff from '../../../../packages/icons/icons/IconEyeOff.vue';
import ReviewFields from './ReviewFields.vue';
import { reviewStatus, type ChangeReviewItem, type ChangeReviewLayout, type ChangeReviewMode } from './review';

const props = withDefaults(defineProps<{
  items: readonly ChangeReviewItem[];
  initiallyOpen?: readonly string[];
  maxHeight?: string | number;
  maxLines?: number;
  maxChars?: number;
}>(), { maxHeight: 360, maxLines: 500, maxChars: 200_000 });

const emit = defineEmits<{ rename: [id: string, name: string]; toggle: [id: string, open: boolean] }>();
const mode = defineModel<ChangeReviewMode>('mode', { default: 'elements' });
const layout = defineModel<ChangeReviewLayout>('layout', { default: 'unified' });
const showUnchanged = defineModel<boolean>('showUnchanged', { default: false });
const { t, n } = useUiLocale();
const uid = useId();
const opened = reactive(new Set(props.initiallyOpen));

watch(() => props.items.map(item => item.id), ids => {
  const valid = new Set(ids);
  for (const id of opened) if (!valid.has(id)) opened.delete(id);
});

const options = computed(() => [
  { value: 'elements' as const, label: t('changeReview.elements') },
  { value: 'code' as const, label: t('changeReview.code') },
]);

const order = { added: 0, modified: 1, deleted: 2, unchanged: 3 };
const statuses = ['added', 'modified', 'deleted'] as const;
const records = computed(() => props.items.map((item, index) => {
  const count = item.count ?? 1;
  return {
    item,
    status: item.status ?? reviewStatus(item.before, item.after),
    region: `${uid}-review-${index}`,
    count: Number.isSafeInteger(count) && count > 0 ? count : 1,
  };
}).sort((a, b) => order[a.status] - order[b.status]));

const matching = computed(() => records.value.filter(row => showUnchanged.value || row.status !== 'unchanged'));
const visible = computed(() => matching.value.filter(row => !row.item.hidden));
const hiddenCount = computed(() => matching.value.reduce((sum, row) => row.item.hidden ? sum + row.count : sum, 0));
const totals = computed(() => {
  const counts = { added: 0, modified: 0, deleted: 0, unchanged: 0 };
  for (const { count, status } of records.value) counts[status] += count;
  return counts;
});

function toggle(id: string): void {
  if (!opened.delete(id)) opened.add(id);
  emit('toggle', id, opened.has(id));
}
</script>

<template>
  <div class="change-review">
    <div class="change-review__toolbar">
      <Segmented v-model="mode" :options="options" size="sm" :aria-label="t('changeReview.view')" />
      <div class="change-review__tools">
        <IconButton size="sm" :label="t('jsonView.unified')" :pressed="layout === 'unified'" @click="layout = 'unified'">
          <IconRows />
        </IconButton>
        <IconButton size="sm" :label="t('jsonView.sideBySide')" :pressed="layout === 'side-by-side'" @click="layout = 'side-by-side'">
          <IconColumns />
        </IconButton>
        <slot name="tools" :hidden-count="hiddenCount" />
        <IconButton size="sm" :label="t('changeReview.showUnchanged')" :pressed="showUnchanged" @click="showUnchanged = !showUnchanged">
          <IconEye v-if="showUnchanged" />
          <IconEyeOff v-else />
        </IconButton>
      </div>
      <div class="change-review__totals" role="status">
        <span v-for="status in statuses" :key="status" :class="`change-review__status--${status}`">
          {{ t(`changeReview.status.${status}`) }} <strong>{{ n(totals[status]) }}</strong>
        </span>
      </div>
    </div>

    <EmptyState
      v-if="!matching.length"
      :title="t(items.length ? 'changeReview.noChanges' : 'changeReview.empty')"
      :description="items.length ? t('changeReview.emptyLead') : undefined"
    />

    <article v-for="{ item, status, region, count } in visible" :key="item.id" class="change-review__card">
      <header class="change-review__header">
        <IconButton
          size="sm"
          class="change-review__toggle"
          :label="t(opened.has(item.id) ? 'changeReview.collapse' : 'changeReview.expand', { name: item.title || t('changeReview.recordName') })"
          :aria-expanded="opened.has(item.id)"
          :aria-controls="region"
          @click="toggle(item.id)"
        >
          <IconChevronDown />
        </IconButton>
        <slot name="leading" :item="item" :status="status" />
        <div class="change-review__title">
          <TextField
            v-if="item.editable"
            size="sm"
            :model-value="item.title"
            :aria-label="t('changeReview.recordName')"
            @update:model-value="emit('rename', item.id, $event)"
          />
          <strong v-else>{{ item.title }}</strong>
          <small v-if="item.subtitle">{{ item.subtitle }}</small>
        </div>
        <span v-if="count > 1" class="change-review__count">×{{ n(count) }}</span>
        <span class="change-review__status" :class="`change-review__status--${status}`">{{ t(`changeReview.status.${status}`) }}</span>
      </header>
      <div :id="region" :hidden="!opened.has(item.id)" role="region" :aria-label="item.title || t('changeReview.recordName')">
        <div v-if="opened.has(item.id)" class="change-review__body">
          <slot name="detail" :item="item" :status="status" />
          <ReviewFields
            v-if="mode === 'elements'"
            :item="item"
            :layout="layout"
            :show-unchanged="showUnchanged || !!item.alwaysShowFields"
            :max-lines="maxLines"
            :max-chars="maxChars"
            :max-height="maxHeight"
          />
          <JsonDiff
            v-else
            :before="item.before"
            :after="item.after"
            :layout="layout"
            :context="showUnchanged ? Infinity : 2"
            :max-lines="maxLines"
            :max-chars="maxChars"
            :max-height="maxHeight"
            :label="item.title || t('jsonView.diffRegion')"
            sort-keys
          />
        </div>
      </div>
    </article>

    <footer v-if="$slots.actions" class="change-review__footer">
      <slot name="actions" :totals="totals" />
    </footer>
  </div>
</template>
