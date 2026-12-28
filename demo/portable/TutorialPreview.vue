<script setup lang="ts">
import { TutorialPreview } from '@remakelive/ui';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, locale } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'tutorials.' + key, default: fallback });
</script>

<template>
  <TutorialPreview :label="text('preview', 'RemakeLive Studio · Demo')" screen>
      <iframe :title="text('feed', 'Live feed')" style="width:100%;height:26rem;border:0"
        :src="'/remakelive-studio/demo/?framed=1&amp;scenario=feed&amp;locale=' + locale" />
    </TutorialPreview>
</template>
