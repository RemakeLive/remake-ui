<script setup lang="ts">
import Button from '../Button.vue';

const props = withDefaults(defineProps<{
  author: string;
  text?: string;
  tone?: 'neutral' | 'chat' | 'gift' | 'like' | 'social';
  selected?: boolean;
  authorLabel?: string;
  messageLabel?: string;
  time?: string;
  datetime?: string;
  neutral?: boolean;
  inline?: boolean;
  compact?: boolean;
  dividers?: boolean;
  alwaysTime?: boolean;
}>(), { tone: 'neutral' });

defineEmits<{ select: []; 'open-author': [] }>();
</script>

<template>
  <article class="rm-event-card event-card"
    :class="[`event-card--${props.tone}`, { 'event-card--selected': selected, 'rm-event-card--neutral': neutral, 'rm-event-card--inline': inline, 'rm-event-card--compact': compact, 'rm-event-card--dividers': dividers, 'rm-event-card--always-time': alwaysTime }]"
    role="listitem" :aria-current="selected || undefined">
    <div class="event-card__body" :class="{ 'event-card__body--gift': $slots.accessory }">
      <div class="event-card__head">
        <Button class="event-card__author" variant="ghost" size="sm" :aria-label="authorLabel || author"
          @click="$emit('open-author')">
          <slot name="event-icon" />
          <slot name="avatar" />
          {{ author }}
          <slot name="author-badges" />
        </Button>
        <time v-if="time" class="event-card__time" :datetime="datetime">{{ time }}</time>
      </div>
      <Button v-if="$slots.message || text?.trim()" class="event-card__content" variant="ghost" size="sm" :aria-label="messageLabel"
        @click="$emit('select')">
        <slot name="message">{{ text }}</slot>
      </Button>
      <div v-if="$slots.accessory" class="event-card__accessory"><slot name="accessory" /></div>
    </div>
  </article>
</template>
