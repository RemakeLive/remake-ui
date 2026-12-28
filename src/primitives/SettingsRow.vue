<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ label: string; description?: string; for?: string; toggle?: boolean }>();
const id = useId();
</script>
<template>
  <div
    class="settings-row"
    :class="{ 'settings-row--toggle': toggle }"
  >
    <div class="settings-row__text">
      <component
        :is="$props.for ? 'label' : 'div'"
        :id="`setting-${id}`"
        :for="$props.for"
        class="settings-row__label"
      >
        <span v-if="$slots.icon" class="settings-row__icon" aria-hidden="true"><slot name="icon" /></span>
        {{ label }}
      </component>
      <p
        v-if="description || $slots.description"
        :id="`setting-description-${id}`"
        class="settings-row__description"
      >
        <slot name="description">{{ description }}</slot>
      </p>
      <slot name="status" />
    </div>
    <div
      class="settings-row__control"
      role="group"
      :aria-labelledby="`setting-${id}`"
      :aria-describedby="description || $slots.description ? `setting-description-${id}` : undefined"
    >
      <slot />
    </div>
    <div
      v-if="$slots.details"
      class="settings-row__details"
    >
      <slot name="details" />
    </div>
  </div>
</template>
