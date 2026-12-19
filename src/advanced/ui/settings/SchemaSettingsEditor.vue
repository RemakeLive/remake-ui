<script setup lang="ts">
import { computed, watch } from 'vue';
import BaseButton from '../../../Button.vue';
import { useUiLocale } from '../../locale';
import type { JsonObject } from '../../types';
import { editableJsonText } from '../json/json-tokens';
import BaseSchemaForm from '../schema-form/BaseSchemaForm.vue';
import type { SchemaRowOptions } from '../schema-form/lib/schema-rows-props';
import { matchesSettings, settingsActions, useSettingsDraft, type SettingsPreset, type SettingsSource } from './settings-draft';

const props = withDefaults(defineProps<SettingsSource & SchemaRowOptions & { saving?: boolean }>(), { switches: true });
const emit = defineEmits<{
  'update:modelValue': [value: JsonObject];
  save: [value: JsonObject];
  discard: [];
  change: [draft: JsonObject];
  dirtyChange: [dirty: boolean];
  draftErrors: [errors: Readonly<Record<string, string>>];
}>();

const { t, localizedText, locale } = useUiLocale();
const { values, errors, invalid, dirty, revision, edit, discard } = useSettingsDraft(props);
const actions = computed(() => {
  void locale.value;
  return settingsActions(props, localizedText);
});
const locked = computed(() => props.disabled || props.saving || props.schema.readOnly === true);
const blocked = computed(() => invalid.value || Object.values(props.fieldErrors ?? {}).some(Boolean));
watch(dirty, next => emit('dirtyChange', next));
watch(errors, next => emit('draftErrors', next));

function change(value: JsonObject): void {
  if (locked.value) return;
  edit(value);
  emit('change', values.value);
}

function apply(valuesToApply: JsonObject): void {
  if (locked.value || invalid.value) return;
  // Committed arrays and objects must not alias the preset or a future reset.
  const patch: JsonObject = JSON.parse(editableJsonText(valuesToApply));
  change({ ...values.value, ...patch });
}

function applyPreset(preset: SettingsPreset): void {
  if (actions.value.presets.includes(preset)) apply(preset.values);
}

function reset(): void {
  if (locked.value) return;
  discard();
  emit('change', values.value);
  emit('discard');
}

function save(): void {
  if (locked.value || !dirty.value || blocked.value) return;
  const next = values.value;
  emit('update:modelValue', next);
  emit('save', next);
}
</script>

<template>
  <div class="schema-settings" :aria-busy="saving || undefined">
    <fieldset v-if="actions.presets.length" class="schema-settings__presets" :disabled="locked || invalid">
      <legend>{{ t('schemaSettings.presets') }}</legend>
      <div class="schema-settings__choices">
        <template v-for="preset in actions.presets" :key="preset.id">
          <slot
            name="preset"
            :preset="preset"
            :active="matchesSettings(values, preset.values)"
            :disabled="locked || invalid"
            :apply="() => applyPreset(preset)"
          >
            <button
              type="button"
              class="schema-settings__preset"
              :aria-pressed="matchesSettings(values, preset.values)"
              @click="apply(preset.values)"
            >
              <strong>{{ preset.label }}</strong>
              <span v-if="preset.hint">{{ preset.hint }}</span>
            </button>
          </slot>
        </template>
      </div>
    </fieldset>
    <BaseSchemaForm
      :key="revision"
      :model-value="values"
      :schema="schema"
      :ui-hints="uiHints"
      :field-options="fieldOptions"
      :field-errors="fieldErrors"
      :field-icons="fieldIcons"
      :suggestions-for="suggestionsFor"
      :open-media-picker="openMediaPicker"
      :switches="switches"
      :compact="compact"
      :disabled="locked"
      @update:model-value="change"
      @draft-errors="errors = $event"
    />
    <div class="schema-settings__footer">
      <slot name="actions" :dirty="dirty" :invalid="blocked" :disabled="locked" />
      <span role="status" :class="{ 'schema-settings__error': blocked }">
        {{ blocked ? t('schemaSettings.invalid') : dirty ? t('schemaSettings.dirty') : t('schemaSettings.clean') }}
      </span>
      <BaseButton
        v-if="Object.keys(actions.defaults).length"
        variant="ghost"
        size="sm"
        :disabled="locked || invalid || matchesSettings(values, actions.defaults)"
        @click="apply(actions.defaults)"
      >{{ t('schemaSettings.defaults') }}</BaseButton>
      <div class="schema-settings__actions">
        <BaseButton :disabled="locked || !dirty" @click="reset">{{ t('schemaSettings.discard') }}</BaseButton>
        <BaseButton variant="primary" :disabled="locked || !dirty || blocked" @click="save">
          {{ t(saving ? 'schemaSettings.saving' : 'schemaSettings.save') }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
