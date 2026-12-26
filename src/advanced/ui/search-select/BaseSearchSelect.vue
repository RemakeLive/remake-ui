<script setup lang="ts">
import { useComponentMotion } from '../../../component-motion';
const componentMotion = useComponentMotion();
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef, watch } from 'vue';
import { useUiLocale } from '../../locale';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import { stepEnabledIndex, firstEnabledIndex, lastEnabledIndex } from '../../../fields/list-navigation';
import { anchoredPopupHost, useAnchoredPosition } from '../../../fields/use-anchored-position';
import { useOutsidePointer } from '../../../fields/use-outside-pointer';
import { useSplitAttrs } from '../../../fields/use-split-attrs';
import type { SearchOption } from './search-option';
import { filterSearchOptions } from './search-option';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    options: readonly SearchOption[];
    placeholder?: string;
    allowCustom?: boolean;
    disabled?: boolean;
    invalid?: boolean;
  }>(),
  { placeholder: undefined, allowCustom: false },
);

const model = defineModel<string>({ default: '' });
const emit = defineEmits<{ search: [query: string] }>();
const { t } = useUiLocale();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const id = useId();
const root = useTemplateRef('root');
const input = useTemplateRef('input');
const listbox = useTemplateRef('listbox');
const open = ref(false);
const teleportTarget = shallowRef<HTMLElement | string>('body');
const popupVariables = ref<Record<string, string>>({});
const query = ref<string | null>(null);
const activeIndex = ref(-1);

const selected = computed(() => props.options.find((option) => option.value === model.value));
const text = computed(() => query.value ?? selected.value?.label ?? model.value);
const filtered = computed(() => filterSearchOptions(props.options, query.value ?? ''));
const optionId = (index: number): string => `${id}-option-${index}`;

const { style, placement: resolvedMotionPlacement } = useAnchoredPosition(root, listbox, open, { offset: 1, matchAnchorWidth: true });
useOutsidePointer([root, listbox], open, () => close(true));

watch(() => props.disabled, disabled => {
  if (disabled) close(false);
});

function show(): void {
  if (props.disabled || open.value) return;
  if (root.value) {
    const computedStyle = getComputedStyle(root.value);
    popupVariables.value = Object.fromEntries(
      Array.from(computedStyle).filter(name => name.startsWith('--')).map(name => [name, computedStyle.getPropertyValue(name)]),
    );
  }
  teleportTarget.value = anchoredPopupHost(root.value);
  open.value = true;
  const selectedIndex = filtered.value.findIndex(option => option.value === model.value && !option.disabled);
  setActive(selectedIndex >= 0 ? selectedIndex : firstEnabledIndex(filtered.value));
}

function close(commit: boolean): void {
  open.value = false;
  if (commit && props.allowCustom && query.value !== null) model.value = query.value.trim();
  query.value = null;
}

function select(index: number): void {
  const option = filtered.value[index];
  if (props.disabled || !option || option.disabled) return;
  model.value = option.value;
  query.value = null;
  open.value = false;
  input.value?.focus();
}

function setActive(index: number): void {
  activeIndex.value = index;
  void nextTick(() => listbox.value?.querySelector(`#${CSS.escape(optionId(index))}`)?.scrollIntoView({ block: 'nearest' }));
}

function onInput(event: Event): void {
  query.value = (event.target as HTMLInputElement).value;
  emit('search', query.value);
  show();
  activeIndex.value = firstEnabledIndex(filtered.value);
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled || event.isComposing) return;
  if (event.key === 'Escape') {
    if (!open.value) return;
    event.stopPropagation();
  }
  if (event.key === 'Tab') {
    close(true);
    return;
  }
  const actions: Record<string, () => void> = {
    ArrowDown: () => (open.value ? setActive(stepEnabledIndex(filtered.value, activeIndex.value, 1)) : show()),
    ArrowUp: () => open.value && setActive(stepEnabledIndex(filtered.value, activeIndex.value, -1)),
    Home: () => open.value && setActive(firstEnabledIndex(filtered.value)),
    End: () => open.value && setActive(lastEnabledIndex(filtered.value)),
    Enter: () => (open.value && activeIndex.value >= 0 ? select(activeIndex.value) : close(true)),
    Escape: () => close(false),
  };
  const action = actions[event.key];
  if (!action) return;
  if (event.key !== 'Home' && event.key !== 'End') event.preventDefault();
  else if (open.value) event.preventDefault();
  action();
}
</script>

<template>
  <span
    ref="root"
    v-bind="rootAttrs"
    class="base-search-select"
    :class="{ 'base-search-select--invalid': invalid, 'base-search-select--disabled': disabled }"
  >
    <span
      v-if="$slots.prefix"
      class="base-search-select__prefix"
    ><slot name="prefix" /></span>
    <img
      v-if="selected?.iconUrl && query === null"
      class="base-search-select__icon"
      :src="selected.iconUrl"
      alt=""
      referrerpolicy="no-referrer"
    >
    <input
      ref="input"
      v-bind="invalid ? { ...controlAttrs, 'aria-invalid': true } : controlAttrs"
      class="base-search-select__input"
      type="text"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="open"
      :aria-controls="open ? `${id}-listbox` : undefined"
      :aria-activedescendant="open && activeIndex >= 0 ? optionId(activeIndex) : undefined"
      :value="text"
      :placeholder="placeholder"
      :disabled="disabled"
      @input="onInput"
      @keydown="onKeydown"
      @click="show"
      @focus="query === null && input?.select()"
    >
    <button
      class="base-search-select__toggle"
      type="button"
      tabindex="-1"
      :aria-label="t('common.showOptions')"
      :disabled="disabled"
      @click="open ? close(false) : (show(), input?.focus())"
    >
      <IconChevronDown :size="12" />
    </button>
    <Teleport v-if="open" :to="teleportTarget">
      <ul
        :id="`${id}-listbox`"
        ref="listbox"
        class="base-search-select__listbox popup-list" :data-rm-motion="componentMotion" :data-rm-side="resolvedMotionPlacement.split('-')[0]"
        role="listbox"
        :style="[style, popupVariables]"
      >
        <li
          v-for="(option, index) in filtered"
          :id="optionId(index)"
          :key="option.value"
          class="base-search-select__option"
          :class="{ 'base-search-select__option--active': index === activeIndex }"
          role="option"
          :aria-selected="option.value === model"
          :aria-disabled="option.disabled || undefined"
          @pointerenter="!option.disabled && (activeIndex = index)"
          @pointerdown.prevent
          @click="select(index)"
        >
          <img
            v-if="option.iconUrl"
            class="base-search-select__icon"
            :src="option.iconUrl"
            alt=""
            loading="lazy"
            referrerpolicy="no-referrer"
          >
          <span class="base-search-select__label">{{ option.label }}</span>
          <span
            v-if="option.detail"
            class="base-search-select__detail"
          >{{ option.detail }}</span>
        </li>
        <li
          v-if="!filtered.length"
          class="base-search-select__empty"
          role="presentation"
        >
          {{ allowCustom ? t('common.useCustomValue', { value: query ?? '' }) : t('common.noOptions') }}
        </li>
      </ul>
    </Teleport>
  </span>
</template>
