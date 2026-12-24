<script setup lang="ts">
import { computed } from 'vue';
import { TutorialGallery, type TutorialEntry, type TutorialLabels } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';
import { IconFlow, IconLink, IconPuzzle, IconLayers, IconCoins, IconShield, IconChat, IconChart, IconGear } from '@remakelive/ui/icons';

const props = defineProps<{ entries?: TutorialEntry[] }>();
const step = defineModel<number>('step', { default: 0 });
defineEmits<{ launch: [entry: TutorialEntry] }>();
const { localizedText, n, locale } = useUiLocale();
const fallback = {
  "catalog": "Catalog",
  "search": "Search tutorials",
  "clear": "Clear search",
  "category": "Category",
  "all": "All",
  "sort": "Sort by",
  "recommended": "Recommended",
  "alphabetical": "Title A–Z",
  "shortest": "Fewest steps",
  "empty": "No tutorials found",
  "reset": "Clear filters",
  "back": "Back",
  "start": "Start tutorial",
  "completed": "Completed",
  "guide": "guide",
  "guides": "guides",
  "step": "step",
  "steps": "steps",
  "automations": "Automations",
  "connection": "Connection",
  "plugins": "Plugins",
  "overlays": "Overlays",
  "points": "Points",
  "diagnostics": "Diagnostics",
  "feed": "Live feed",
  "analytics": "Analytics",
  "settings": "Settings",
  "feedTitle": "Live feed",
  "feedSummary": "Chat, gifts and reactions arriving from the live room.",
  "feedStep0": "Choose the feed view",
  "feedStep1": "Filter the activity",
  "feedStep2": "Search for a message",
  "feedStep3": "Read the live wall",
  "feedStep4": "Pause, clear and inspect"
};
const text = (key: keyof typeof fallback) => localizedText({ i18key: 'tutorials.' + key, default: fallback[key] });
const labels = computed<TutorialLabels>(() => ({
  title: text('catalog'),
  search: text('search'),
  clear: text('clear'),
  category: text('category'),
  all: text('all'),
  sort: text('sort'),
  recommended: text('recommended'),
  alphabetical: text('alphabetical'),
  shortest: text('shortest'),
  empty: text('empty'),
  reset: text('reset'),
  back: text('back'),
  start: text('start'),
  completed: text('completed'),
  guides: count => n(count) + ' ' + text(count === 1 ? 'guide' : 'guides'),
  steps: count => n(count) + ' ' + text(count === 1 ? 'step' : 'steps'),
}));
const categories = computed(() => [
  { id: 'automations', label: text('automations'), icon: IconFlow, color: 'var(--color-chart-4)' },
  { id: 'connection', label: text('connection'), icon: IconLink, color: 'var(--color-chart-1)' },
  { id: 'plugins', label: text('plugins'), icon: IconPuzzle, color: 'var(--color-chart-2)' },
  { id: 'overlays', label: text('overlays'), icon: IconLayers, color: 'var(--color-chart-3)' },
  { id: 'points', label: text('points'), icon: IconCoins, color: 'var(--color-chart-4)' },
  { id: 'diagnostics', label: text('diagnostics'), icon: IconShield, color: 'var(--color-chart-1)' },
  { id: 'feed', label: text('feed'), icon: IconChat, color: 'var(--color-chart-2)' },
  { id: 'analytics', label: text('analytics'), icon: IconChart, color: 'var(--color-chart-5)' },
  { id: 'settings', label: text('settings'), icon: IconGear, color: 'var(--color-chart-3)' },
]);
const guides = computed<TutorialEntry[]>(() => props.entries ?? [{
  id: 'feed', category: 'feed', title: text('feedTitle'), description: text('feedSummary'),
  steps: [text('feedStep0'), text('feedStep1'), text('feedStep2'), text('feedStep3'), text('feedStep4')],
}]);
</script>

<template>
  <TutorialGallery v-model:step="step" :entries="guides" :labels="labels" :locale="locale" :categories="categories"
    read-only @launch="$emit('launch', $event)">
    <template v-if="$slots.preview" #preview="scope"><slot name="preview" v-bind="scope" /></template>
    <template v-if="$slots.actions" #actions="scope"><slot name="actions" v-bind="scope" /></template>
  </TutorialGallery>
</template>
