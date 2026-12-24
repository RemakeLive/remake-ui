<script setup lang="ts">
import { computed, ref } from 'vue';
import { CatalogRow, MetricGroup } from '@remakelive/ui';
import { IconPlay, IconZap } from '@remakelive/ui/icons';
import { useUiLocale } from '@remakelive/ui/advanced';

const { localizedText, n } = useUiLocale();
const text = (key: string, fallback: string) => localizedText({ i18key: 'metrics.' + key, default: fallback });
const active = ref('default');
const profiles = computed(() => [
  { id: 'default', name: text('default', 'Default'), events: 3, actions: 6 },
  { id: 'live', name: text('live', 'Live alerts'), events: 12, actions: 18 },
]);
</script>

<template>
  <ul style="margin:0;padding:0;list-style:none;min-width:0;width:100%">
    <CatalogRow v-for="profile in profiles" :key="profile.id" :title="profile.name" openable
      :aria-current="active === profile.id ? 'true' : undefined"
      :style="active === profile.id ? { background: 'var(--color-bg-selected)', color: 'var(--color-text-on-selection)', borderColor: 'var(--color-border-selected)' } : {}"
      @open="active = profile.id">
      <template #metadata>
        <MetricGroup :label="n(profile.events) + ' ' + text('events', 'events') + ', ' + n(profile.actions) + ' ' + text('actions', 'actions')"
          :style="active === profile.id ? { color: 'color-mix(in srgb, var(--color-text-on-selection) 78%, transparent)' } : {}"
          :items="[{ id: 'events', icon: IconZap, value: n(profile.events) }, { id: 'actions', icon: IconPlay, value: n(profile.actions) }]" />
      </template>
    </CatalogRow>
  </ul>
</template>
