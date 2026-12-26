<script setup lang="ts" generic="T extends string | number">
import Panel from '../advanced/ui/panel/BasePanel.vue';
import Tabs from '../advanced/ui/tabs/BaseTabs.vue';
import type { TabOption } from '../advanced/ui/tabs/tab-types';
import IconButton from '../advanced/ui/button/BaseIconButton.vue';
import IconClose from '../../packages/icons/icons/IconClose.vue';

defineProps<{
  title: string;
  tabs: readonly TabOption<T>[];
  closeLabel: string;
  tabLabel?: string;
  compact?: boolean;
}>();
const selected = defineModel<T>({ required: true });
defineEmits<{ close: [] }>();
</script>

<template>
  <section v-if="compact" class="base-panel rm-inspector-panel rm-inspector-panel--compact" :aria-label="title">
    <Tabs v-model="selected" class="rm-inspector-panel__tabs" :tabs="tabs" :label="tabLabel || title" :host-panel-motion="true">
      <template #bar>
        <IconButton :label="closeLabel" size="sm" @click="$emit('close')"><slot name="close-icon"><IconClose /></slot></IconButton>
      </template>
      <template #default="{ value }"><div class="rm-inspector-panel__body"><slot :value="value" /></div></template>
    </Tabs>
  </section>
  <Panel v-else class="rm-inspector-panel" :title="title" header-layout="inline" flush>
    <template #actions>
      <IconButton :label="closeLabel" size="sm" @click="$emit('close')"><IconClose /></IconButton>
    </template>
    <Tabs v-model="selected" class="rm-inspector-panel__tabs" :tabs="tabs" :label="tabLabel">
      <template #default="{ value }">
        <div class="rm-inspector-panel__body">
          <slot :value="value" />
        </div>
      </template>
    </Tabs>
  </Panel>
</template>
