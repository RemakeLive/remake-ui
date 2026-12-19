<script setup lang="ts">
import { computed, nextTick, toRaw, useId, useTemplateRef, watch } from 'vue';
import BaseButton from '../../../Button.vue';
import BaseComboBox from '../../../fields/ComboBox.vue';
import BaseTextField from '../../../fields/TextField.vue';
import { useUiLocale } from '../../locale';
import BaseIconButton from '../button/BaseIconButton.vue';
import BaseSegmented from '../segmented/BaseSegmented.vue';
import BaseTagsInput from '../tags-input/BaseTagsInput.vue';
import IconCopy from '../../../../packages/icons/icons/IconCopy.vue';
import IconPlus from '../../../../packages/icons/icons/IconPlus.vue';
import IconTrash from '../../../../packages/icons/icons/IconTrash.vue';
import {
  conditionIssue, conditionOperators, conditionRule,
  type ConditionField, type ConditionMatchMode, type ConditionRule,
} from './conditions';

const props = withDefaults(defineProps<{
  fields: readonly ConditionField[];
  disabled?: boolean;
  /** Disable built-in controls when the host provides its own toolbar. */
  showAdd?: boolean;
  showMatchMode?: boolean;
  /** Stable row identity for hosts that recreate the rules when translating their model. */
  getRowKey?: (rule: ConditionRule, index: number) => string | number;
}>(), { showAdd: true, showMatchMode: true });
const rules = defineModel<ConditionRule[]>({ required: true });
const matchMode = defineModel<ConditionMatchMode>('matchMode', { default: 'and' });
const emit = defineEmits<{ validation: [result: { valid: boolean; errors: string[] }] }>();
const { t, locale } = useUiLocale();
const id = useId();
const root = useTemplateRef('root');
const modes = computed(() => [
  { value: 'and', label: t('conditionBuilder.and') },
  { value: 'or', label: t('conditionBuilder.or') },
] as const);
const choices = computed(() => {
  void locale.value;
  return props.fields.map(field => {
    const operators = conditionOperators(field, t);
    return { ...field, operators, disabled: !operators.length };
  });
});
const first = computed(() => choices.value.find(item => !item.disabled));

// Keep the focused control mounted across immutable edits without persisting UI ids.
let counter = 0;
const keys = new WeakMap<ConditionRule, number>();
function rowKey(rule: ConditionRule): number {
  const raw = toRaw(rule);
  if (!keys.has(raw)) keys.set(raw, ++counter);
  return keys.get(raw)!;
}

const descriptors = computed(() => {
  // A caller can reuse the same rule object in more than one position.
  const occurrences = new Map<number, number>();
  return rules.value.map((source, index) => {
    const rule = source && typeof source === 'object' ? source : { field: '', operator: '' };
    const field = choices.value.find(choice => choice.value === rule.field);
    const operator = field?.operators.find(choice => choice.value === rule.operator);
    const issue = conditionIssue(rule, field, operator);
    const serial = rowKey(rule);
    const occurrence = occurrences.get(serial) ?? 0;
    occurrences.set(serial, occurrence + 1);
    const identity = `${serial}-${occurrence}`;
    const key = props.getRowKey?.(rule, index) ?? identity;
    return {
      rule, field, operator, serial, key, identity, fieldId: rule.field, operatorId: rule.operator,
      inputKind: operator ? operator.input ?? 'single' : undefined,
      error: issue ? t(`conditionBuilder.${issue}`) : '', id: `${id}-${index}`,
    };
  });
});
// Snapshot the operand type and keep a token only for a continuous row lifetime.
// A surviving object can move into a removed row's index-based host key.
type Row = (typeof descriptors.value)[number] & { token: symbol };
const removing = new Set<symbol>();
const rows = computed<Row[]>((previous = []) => {
  const byIdentity = new Map(previous.map(row => [row.identity, row]));
  const byKey = new Map(previous.map(row => [row.key, row]));
  const live = new Set(descriptors.value.map(row => row.identity));
  return descriptors.value.map(row => {
    const keyed = byKey.get(row.key);
    const prior = byIdentity.get(row.identity) ?? (keyed && !live.has(keyed.identity) ? keyed : undefined);
    const token = prior && !removing.has(prior.token)
      && prior.fieldId === row.fieldId && prior.operatorId === row.operatorId && prior.inputKind === row.inputKind
      ? prior.token : Symbol();
    return { ...row, token };
  });
});

function withRow(token: symbol, action: (index: number, rule: ConditionRule) => void): void {
  if (removing.has(token)) return;
  const index = rows.value.findIndex(row => row.token === token);
  if (index >= 0) action(index, rows.value[index].rule);
}

watch(() => rows.value.map(row => row.error), (errors, previous) => {
  if (!previous || previous.length !== errors.length || errors.some((error, index) => error !== previous[index])) {
    emit('validation', { valid: !errors.some(Boolean), errors });
  }
}, { immediate: true });

function replace(index: number, next: ConditionRule): void {
  const row = rows.value[index];
  if (props.disabled || !row) return;
  keys.set(next, row.serial);
  rules.value = rules.value.map((rule, position) => position === index ? next : rule);
}

function fieldChanged(index: number, value?: string): void {
  if (value === undefined || value === rows.value[index]?.rule.field) return;
  const field = choices.value.find(choice => choice.value === value);
  if (field?.operators.length) replace(index, conditionRule(field, field.operators[0]));
}

function operatorChanged(index: number, value?: string): void {
  const { field, rule } = rows.value[index];
  if (value === undefined || value === rule.operator) return;
  const operator = field?.operators.find(choice => choice.value === value);
  if (field && operator) replace(index, conditionRule(field, operator, rule));
}

function splice(index: number, remove: number, ...items: ConditionRule[]): void {
  if (props.disabled) return;
  // When the host reconstructs all rules and reuses a positional key, the
  // removed row cannot be identified from the next model alone.
  const removed = remove ? rows.value[index]?.token : undefined;
  if (removed) removing.add(removed);
  const next = [...rules.value];
  next.splice(index, remove, ...items);
  rules.value = next;
  void nextTick(() => {
    if (removed) removing.delete(removed);
    const targets = root.value?.querySelectorAll<HTMLElement>('.condition-builder__field [role="combobox"]');
    const target = targets?.[Math.min(index, next.length - 1)] ?? root.value?.querySelector<HTMLElement>('.condition-builder__add');
    target?.focus();
  });
}

function add(): void {
  const field = first.value;
  if (field) splice(rules.value.length, 0, conditionRule(field, field.operators[0]));
}

function duplicate(index: number): void {
  const copy = { ...rules.value[index] };
  if (Array.isArray(copy.value)) copy.value = [...copy.value];
  splice(index + 1, 0, copy);
}
</script>

<template>
  <div ref="root" class="condition-builder" role="group" :aria-label="t('conditionBuilder.label')">
    <div v-if="showMatchMode && rows.length > 1" class="condition-builder__mode">
      <span>{{ t('conditionBuilder.match') }}</span>
      <BaseSegmented
        v-model="matchMode"
        :options="modes"
        :aria-label="t('conditionBuilder.match')"
        :disabled="disabled"
      />
    </div>
    <p v-if="!rows.length" class="condition-builder__empty">
      {{ t(first ? 'conditionBuilder.empty' : 'conditionBuilder.noFields') }}
    </p>
    <div
      v-for="({ rule, field, operator, key, token, id: rowId, error }, index) in rows"
      :key="key"
      :data-condition-index="index"
      class="condition-builder__row"
      role="group"
      :aria-label="t('conditionBuilder.row', { index: index + 1 })"
    >
      <div class="condition-builder__field">
        <label :for="rowId + '-field'">{{ t('conditionBuilder.field') }}</label>
        <BaseComboBox
          :id="rowId + '-field'"
          :options="choices"
          :model-value="rule.field"
          :placeholder="rule.field"
          :disabled="disabled || !first"
          :aria-invalid="!field || undefined"
          :aria-describedby="error ? rowId : undefined"
          @update:model-value="fieldChanged(index, $event)"
        />
      </div>
      <div class="condition-builder__operator">
        <label :for="rowId + '-operator'">{{ t('conditionBuilder.operator') }}</label>
        <BaseComboBox
          :id="rowId + '-operator'"
          :options="field?.operators ?? []"
          :model-value="rule.operator"
          :placeholder="rule.operator"
          :disabled="disabled || !field?.operators.length"
          :aria-invalid="!operator || undefined"
          :aria-describedby="error ? rowId : undefined"
          @update:model-value="operatorChanged(index, $event)"
        />
      </div>
      <div v-if="operator && operator.input !== 'none'" class="condition-builder__value">
        <label :for="rowId + '-value'">{{ t('conditionBuilder.value') }}</label>
        <BaseTagsInput
          v-if="operator.input === 'list'"
          :key="JSON.stringify([rule.field, rule.operator])"
          :id="rowId + '-value'"
          :model-value="Array.isArray(rule.value) ? rule.value.filter(value => typeof value === 'string') : []"
          :placeholder="t('conditionBuilder.tag')"
          :disabled="disabled"
          :aria-invalid="Boolean(error) || undefined"
          :aria-describedby="error ? rowId : undefined"
          @update:model-value="replace(index, { ...rule, value: $event })"
        />
        <slot
          v-else-if="field?.customValue && $slots.value"
          name="value"
          :id="rowId + '-value'"
          :index="index"
          :rule="rule"
          :disabled="disabled"
          :error="error"
          :described-by="error ? rowId : undefined"
          :update="(value: string) => withRow(token, (i, current) => replace(i, { ...current, value }))"
        />
        <BaseComboBox
          v-else-if="field?.options"
          :id="rowId + '-value'"
          :options="field.options"
          :model-value="typeof rule.value === 'string' ? rule.value : undefined"
          :disabled="disabled"
          :aria-invalid="Boolean(error) || undefined"
          :aria-describedby="error ? rowId : undefined"
          @update:model-value="replace(index, { ...rule, value: $event })"
        />
        <BaseTextField
          v-else
          :id="rowId + '-value'"
          :model-value="typeof rule.value === 'string' ? rule.value : ''"
          :inputmode="field?.kind === 'number' ? 'decimal' : undefined"
          :disabled="disabled"
          :invalid="Boolean(error)"
          :aria-describedby="error ? rowId : undefined"
          @update:model-value="replace(index, { ...rule, value: $event })"
        />
      </div>
      <div class="condition-builder__actions">
        <slot
          name="actions"
          :index="index"
          :rule="rule"
          :disabled="disabled"
          :duplicate="() => withRow(token, duplicate)"
          :remove="() => withRow(token, i => splice(i, 1))"
        >
          <BaseIconButton :label="t('conditionBuilder.duplicate', { index: index + 1 })" :disabled="disabled" @click="duplicate(index)">
            <IconCopy />
          </BaseIconButton>
          <BaseIconButton :label="t('conditionBuilder.remove', { index: index + 1 })" :disabled="disabled" @click="splice(index, 1)">
            <IconTrash />
          </BaseIconButton>
        </slot>
      </div>
      <slot name="detail" :index="index" :rule="rule" :disabled="disabled" />
      <p v-if="error" :id="rowId" class="condition-builder__error" role="status">{{ error }}</p>
    </div>
    <BaseButton v-if="showAdd" class="condition-builder__add" :disabled="disabled || !first" @click="add">
      <template #icon><IconPlus :size="14" /></template>
      {{ t('conditionBuilder.add') }}
    </BaseButton>
  </div>
</template>
