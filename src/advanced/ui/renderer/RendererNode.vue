<script setup lang="ts">
import { computed, inject, onBeforeUnmount, useId } from 'vue';
import Button from '../../../Button.vue';
import Card from '../../../Card.vue';
import Checkbox from '../../../fields/Checkbox.vue';
import ComboBox from '../../../fields/ComboBox.vue';
import Slider from '../../../fields/Slider.vue';
import TextField from '../../../fields/TextField.vue';
import { useUiLocale } from '../../locale';
import type { JsonObject, JsonPrimitive } from '../../types';
import SchemaForm from '../schema-form/BaseSchemaForm.vue';
import { ownField } from '../schema-form/lib/own-field';
import Status from '../status/BaseStatus.vue';
import { rendererKey } from './context';
import { rendererNodeKey, type SchemaNode } from './schema';

const props = defineProps<{ node: SchemaNode; disabled?: boolean }>();
const ctx = inject(rendererKey)!;
const { t } = useUiLocale();
const id = useId();
const locked = computed(() => {
  const { disabled, disabledWhen } = props.node;
  if (props.disabled || disabled) return true;
  if (!disabledWhen) return false;
  const value = ownField(ctx.values, disabledWhen.bind);
  return disabledWhen.values.some(expected => expected === value);
});
const bound = computed(() => 'bind' in props.node && props.node.bind
  ? ownField(ctx.values, props.node.bind) : ctx.values);
const formValues = computed(() => {
  const value = bound.value;
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
});
const choices = computed(() => {
  const node = props.node;
  if (node.type !== 'select' && node.type !== 'list') return [];
  const source = node.optionsFrom && ownField(ctx.settings.options, node.optionsFrom);
  // Only pass option data, never component references or arbitrary Vue props from JSON.
  return (source || node.options || []).map(({ label, value, disabled }) => ({ label, value, disabled }));
});
const range = computed(() => {
  if (props.node.type !== 'range') return 0;
  const { min = 0, max = 100 } = props.node;
  return typeof bound.value === 'number' && Number.isFinite(bound.value) ? Math.max(min, Math.min(max, bound.value)) : min;
});
const busy = computed(() => props.node.type === 'button' && ctx.settings.busyActions?.includes(props.node.action));

function write(value: JsonPrimitive | JsonObject | undefined) {
  if (locked.value || value === undefined) return;
  const node = props.node;
  if ('bind' in node && node.bind) ctx.update({ ...ctx.values, [node.bind]: value });
  else if (node.type === 'form' && value !== null && typeof value === 'object') ctx.update(value);
}
onBeforeUnmount(() => ctx.setInvalid(id, false));
</script>

<template>
  <component :is="node.type === 'card' ? Card : 'div'" v-if="node.type === 'stack' || node.type === 'card'">
    <div class="rm-schema-renderer__stack">
      <h3 v-if="node.title" class="rm-schema-renderer__heading">{{ node.title }}</h3>
      <RendererNode
        v-for="(child, index) in node.children"
        :key="rendererNodeKey(child, index)"
        :node="child" :disabled="locked"
      />
    </div>
  </component>
  <div v-else-if="node.type === 'text'">
    <h3 v-if="node.title" class="rm-schema-renderer__heading">{{ node.title }}</h3>
    <p class="rm-schema-renderer__copy">{{ node.text }}</p>
  </div>
  <Status v-else-if="node.type === 'status'" role="status" :label="node.text" :tone="node.tone" />
  <hr v-else-if="node.type === 'separator'" class="rm-schema-renderer__separator">
  <section v-else-if="node.type === 'form'" class="rm-schema-renderer__stack">
    <h3 v-if="node.title" class="rm-schema-renderer__heading">{{ node.title }}</h3>
    <SchemaForm
      :schema="node.schema" :ui-hints="node.uiHints" :field-options="ctx.settings.options"
      :open-media-picker="ctx.settings.openMediaPicker"
      :model-value="formValues" :disabled="locked" @update:model-value="write"
      @draft-errors="ctx.setInvalid(id, Object.keys($event).length > 0)"
    />
  </section>
  <div v-else-if="node.type === 'list'">
    <h3 v-if="node.title" class="rm-schema-renderer__heading">{{ node.title }}</h3>
    <ul v-if="choices.length" class="rm-schema-renderer__list">
      <li v-for="option in choices" :key="option.value">
        <span>{{ option.label }}</span> <code>{{ option.value }}</code>
      </li>
    </ul>
    <p v-else class="rm-schema-renderer__copy">{{ t('schemaRenderer.empty') }}</p>
  </div>
  <Checkbox v-else-if="node.type === 'checkbox'" :disabled="locked" :model-value="bound === true" @update:model-value="write">
    {{ node.label }}
  </Checkbox>
  <div v-else-if="node.type === 'select' || node.type === 'input' || node.type === 'range'" class="rm-schema-renderer__control">
    <label :for="id">{{ node.label }}</label>
    <ComboBox
      v-if="node.type === 'select'" :id="id" :options="choices" :disabled="locked"
      :model-value="typeof bound === 'string' ? bound : undefined" @update:model-value="write"
    />
    <TextField
      v-else-if="node.type === 'input'" :id="id" :disabled="locked"
      :model-value="typeof bound === 'string' ? bound : ''" @update:model-value="write"
    />
    <template v-else-if="node.type === 'range'">
      <Slider :id="id" :min="node.min" :max="node.max" :step="node.step" :disabled="locked"
        :model-value="range" @update:model-value="write" />
      <output :for="id">{{ range }}</output>
    </template>
  </div>
  <Button
    v-else-if="node.type === 'button'" :disabled="locked || busy || ctx.invalid" :variant="node.variant"
    :aria-busy="busy" @click="!locked && ctx.action(node.action)"
  >{{ node.label }}</Button>
</template>
