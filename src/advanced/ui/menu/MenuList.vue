<script setup lang="ts">
import { useComponentMotion } from '../../../component-motion';
const componentMotion = useComponentMotion();
import { computed, inject, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import IconCheck from '../../../../packages/icons/icons/IconCheck.vue';
import IconChevronRight from '../../../../packages/icons/icons/IconChevronRight.vue';
import type { AnchorTarget, Placement } from '../../../fields/anchored-position';
import { firstEnabledIndex, lastEnabledIndex, stepEnabledIndex, typeaheadIndex } from '../../../fields/list-navigation';
import { anchoredPopupHost, useAnchoredPosition } from '../../../fields/use-anchored-position';
import { isMenuAction, menuContextKey, type MenuEntry } from './menu-types';

const props = withDefaults(
  defineProps<{
    items: readonly MenuEntry[];
    anchor: AnchorTarget | null;
    placement?: Placement;
    focusFirst?: boolean;
    nested?: boolean;
  }>(),
  { placement: 'bottom-start' },
);

const emit = defineEmits<{ close: [] }>();

const injected = inject(menuContextKey);
if (!injected) throw new Error('MenuList must be rendered inside a menu.');
const context = injected;
const list = useTemplateRef('list');
const itemElements = ref<HTMLElement[]>([]);
const activeIndex = ref(-1);
const submenuIndex = ref<number | null>(null);
const anchor = computed(() => props.anchor);
const teleportTarget = computed(() => {
  const source = typeof Element !== 'undefined' && anchor.value instanceof Element
    ? anchor.value
    : typeof document !== 'undefined' ? document.activeElement : null;
  return anchoredPopupHost(source);
});
const popupVariables = ref<Record<string, string>>({});
const { style, placement: resolvedMotionPlacement } = useAnchoredPosition(anchor, list, ref(true), { placement: props.placement, offset: props.nested ? -2 : 1 });

const navigable = computed(() =>
  props.items.map((entry) => (isMenuAction(entry) ? entry : { disabled: true })),
);
const submenuItems = computed(() => {
  if (submenuIndex.value === null) return null;
  const entry = props.items[submenuIndex.value];
  return entry && isMenuAction(entry) ? (entry.children ?? null) : null;
});

let hoverTimer: ReturnType<typeof setTimeout> | undefined;
let submenuFocusFirst = false;

function focusItem(index: number): void {
  activeIndex.value = index;
  itemElements.value[index]?.focus({ preventScroll: true });
}

function openSubmenu(index: number, focusFirst: boolean): void {
  const entry = props.items[index];
  if (!entry || !isMenuAction(entry) || entry.disabled || !entry.children?.length) return;
  submenuFocusFirst = focusFirst;
  submenuIndex.value = index;
}

function closeSubmenu(): void {
  if (submenuIndex.value === null) return;
  const index = submenuIndex.value;
  submenuIndex.value = null;
  focusItem(index);
}

function activate(index: number): void {
  const entry = props.items[index];
  if (!entry || !isMenuAction(entry) || entry.disabled) return;
  if (entry.children?.length) openSubmenu(index, true);
  else context.select(entry);
}

function onPointerEnter(index: number): void {
  const entry = props.items[index];
  if (!entry || !isMenuAction(entry)) return;
  focusItem(index);
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => {
    if (entry.children?.length && !entry.disabled) openSubmenu(index, false);
    else submenuIndex.value = null;
  }, 150);
}

let typeahead = '';
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined;

function onTypeahead(key: string): void {
  clearTimeout(typeaheadTimer);
  typeahead += key;
  typeaheadTimer = setTimeout(() => {
    typeahead = '';
  }, 500);
  const index = typeaheadIndex(navigable.value, typeahead, activeIndex.value);
  if (index >= 0) focusItem(index);
}

function onKeydown(event: KeyboardEvent): void {
  const actions: Record<string, () => void> = {
    ArrowDown: () => focusItem(stepEnabledIndex(navigable.value, activeIndex.value, 1)),
    ArrowUp: () =>
      focusItem(
        activeIndex.value < 0
          ? lastEnabledIndex(navigable.value)
          : stepEnabledIndex(navigable.value, activeIndex.value, -1),
      ),
    Home: () => focusItem(firstEnabledIndex(navigable.value)),
    End: () => focusItem(lastEnabledIndex(navigable.value)),
    ArrowRight: () => {
      const entry = props.items[activeIndex.value];
      if (entry && isMenuAction(entry) && entry.children?.length && !entry.disabled) openSubmenu(activeIndex.value, true);
      else context.navigate(1);
    },
    ArrowLeft: () => (props.nested ? emit('close') : context.navigate(-1)),
    Escape: () => (props.nested ? emit('close') : context.closeAll()),
    Enter: () => activate(activeIndex.value),
    ' ': () => activate(activeIndex.value),
    Tab: context.closeAll,
  };
  const action = actions[event.key];
  if (action) {
    event.preventDefault();
    event.stopPropagation();
    action();
  } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    onTypeahead(event.key);
  }
}

onMounted(() => {
  const source = anchor.value instanceof Element ? anchor.value : document.activeElement;
  if (source) {
    const computedStyle = getComputedStyle(source);
    popupVariables.value = Object.fromEntries(
      Array.from(computedStyle).filter(name => name.startsWith('--')).map(name => [name, computedStyle.getPropertyValue(name)]),
    );
  }
  if (props.focusFirst) focusItem(firstEnabledIndex(navigable.value));
  else list.value?.focus({ preventScroll: true });
});

onBeforeUnmount(() => {
  clearTimeout(hoverTimer);
  clearTimeout(typeaheadTimer);
});
</script>

<template>
  <Teleport :to="teleportTarget">
    <ul
      ref="list"
      class="menu-list popup-list" :data-rm-motion="componentMotion" :data-rm-side="resolvedMotionPlacement.split('-')[0]"
      role="menu"
      tabindex="-1"
      :data-menu-root="context.rootId"
      :style="[style, popupVariables]"
      @keydown="onKeydown"
      @contextmenu.prevent
    >
      <template
        v-for="(entry, index) in items"
        :key="entry.id"
      >
        <li
          v-if="!isMenuAction(entry)"
          class="menu-list__separator"
          role="separator"
        />
        <li
          v-else
          :ref="(element) => (itemElements[index] = element as HTMLElement)"
          class="menu-list__item"
          :class="{ 'menu-list__item--active': index === activeIndex || index === submenuIndex }"
          :role="entry.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
          tabindex="-1"
          :aria-checked="entry.checked"
          :aria-disabled="entry.disabled || undefined"
          :aria-haspopup="entry.children?.length ? 'menu' : undefined"
          :aria-expanded="entry.children?.length ? index === submenuIndex : undefined"
          @pointerenter="onPointerEnter(index)"
          @click="activate(index)"
        >
          <span class="menu-list__icon">
            <IconCheck v-if="entry.checked" />
            <component
              :is="entry.icon"
              v-else-if="entry.icon"
              :style="entry.color ? { color: entry.color } : undefined"
            />
          </span>
          <span class="menu-list__text">
            <span class="menu-list__label">{{ entry.label }}</span>
            <span
              v-if="entry.detail"
              class="menu-list__detail"
              :title="entry.detail"
            >{{ entry.detail }}</span>
          </span>
          <span
            v-if="entry.shortcut"
            class="menu-list__shortcut"
          >{{ entry.shortcut }}</span>
          <IconChevronRight
            v-if="entry.children?.length"
            class="menu-list__submenu"
            :size="12"
          />
        </li>
      </template>
    </ul>
    <MenuList
      v-if="submenuItems && submenuIndex !== null"
      :key="submenuIndex"
      :items="submenuItems"
      :anchor="itemElements[submenuIndex] ?? null"
      placement="right-start"
      :focus-first="submenuFocusFirst"
      nested
      @close="closeSubmenu"
    />
  </Teleport>
</template>
