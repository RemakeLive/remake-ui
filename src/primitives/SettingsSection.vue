<script setup lang="ts">
import { useId } from 'vue';
import { usePresentation } from '../presentation';

const props = defineProps<{ title: string; description?: string }>();
const visual = usePresentation(props, { title: 'text', description: 'text' });
const id = useId();
</script>

<template>
  <section
    class="rm-settings-section"
    :aria-labelledby="id + '-title'"
    :aria-describedby="visual.description || $slots.description ? id + '-description' : undefined"
  >
    <header class="rm-settings-section__header">
      <div class="rm-settings-section__heading">
        <h2 :id="id + '-title'">
          <span v-if="$slots.icon" class="rm-settings-section__icon" aria-hidden="true"><slot name="icon" /></span>
          {{ visual.title }}
        </h2>
        <div v-if="visual.description || $slots.description" :id="id + '-description'" class="rm-settings-section__description">
          <slot name="description">{{ visual.description }}</slot>
        </div>
      </div>
      <div v-if="$slots.actions" class="rm-settings-section__actions"><slot name="actions" /></div>
    </header>
    <div class="rm-settings-section__body"><slot /></div>
    <footer v-if="$slots.footer" class="rm-settings-section__footer"><slot name="footer" /></footer>
  </section>
</template>
