<script setup lang="ts">
import { ref } from 'vue';
import { TutorialCard } from '@remakelive/ui';
import { IconChat } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const open = ref(false);
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
</script>

<template>
  <TutorialCard :icon="IconChat" color="var(--color-chart-4)" :aria-expanded="open"
    :title="text('feed', 'Live feed')" :meta="n(2) + ' ' + text('guides', 'guides')" @click="open = !open" />
  <ul v-if="open">
    <li>{{ text('feedTitle', 'Live feed') }}</li>
    <li>{{ text('inspector', 'Feed inspector') }}</li>
  </ul>
</template>
