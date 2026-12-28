<script setup lang="ts">
import { computed, ref } from 'vue';
import { TutorialFrame } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const index = ref(0);
const { locale, localizedText } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
const src = computed(() => {
  const url = new URL('/remakelive-studio/demo/', window.location.origin);
  url.search = new URLSearchParams({ framed: '1', preview: '1', tour: 'feed', scenario: 'feed', locale: locale.value }).toString();
  return url.href;
});
</script>

<template>
  <TutorialFrame v-model:index="index" :src="src" :title="text('feedTitle', 'Live feed')"
    :step-ids="['view', 'filters', 'search', 'stage', 'controls']"
    :labels="{
      preview: text('preview', 'RemakeLive Studio · Demo'), open: text('open', 'Open in new tab'),
      reset: text('resetPreview', 'Restart guide'), closed: text('closed', 'Guide closed'),
      full: text('full', 'Full screen'), exit: text('exit', 'Exit full screen'), failed: text('failed', 'Guide unavailable'),
    }" />
</template>
