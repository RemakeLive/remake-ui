<script setup lang="ts">
import type { Component } from 'vue';

defineProps<{ items: readonly { id: string; label: string; value: string | number; icon?: Component }[] }>();
</script>

<template>
  <dl v-if="items.length" class="rm-detail-metrics">
    <div v-for="item in items" :key="item.id" class="rm-detail-metrics__cell">
      <dt><component :is="item.icon" v-if="item.icon" aria-hidden="true" />{{ item.label }}</dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
</template>
