<script setup lang="ts">
import Button from '../Button.vue';
import IconChevronRight from '../../packages/icons/icons/IconChevronRight.vue';

const props = withDefaults(defineProps<{
  author: string;
  text?: string;
  tone?: 'neutral' | 'chat' | 'gift' | 'like' | 'social';
  selected?: boolean;
  authorLabel?: string;
  authorDescription?: string;
  messageLabel?: string;
  messageDescription?: string;
  time?: string;
  datetime?: string;
  neutral?: boolean;
  inline?: boolean;
  compact?: boolean;
  dividers?: boolean;
  alwaysTime?: boolean;
  transcript?: boolean;
}>(), { tone: 'neutral' });

defineEmits<{ select: [trigger: EventTarget | null]; 'open-author': [trigger: EventTarget | null] }>();
</script>

<template>
  <article class="rm-event-card event-card"
    :class="[`event-card--${props.tone}`, { 'event-card--selected': selected, 'rm-event-card--neutral': neutral || transcript, 'rm-event-card--inline': inline, 'rm-event-card--compact': compact, 'rm-event-card--dividers': dividers, 'rm-event-card--always-time': alwaysTime, 'rm-event-card--transcript': transcript }]"
    role="listitem" :aria-current="selected || undefined">
    <div v-if="transcript" class="event-card__transcript">
      <Button class="event-card__author" variant="ghost" size="sm" :aria-label="authorLabel || author" :aria-description="authorDescription"
        @click="$emit('open-author', $event.currentTarget)">
        <slot name="avatar">{{ author }}</slot>
      </Button>
      <Button class="event-card__content" variant="ghost" size="sm" :aria-label="messageLabel" :aria-description="messageDescription"
        @click="$emit('select', $event.currentTarget)">
        <span class="event-card__transcript-text">
          <span class="event-card__transcript-author">
            <slot name="event-icon" />
            <span class="event-card__name">{{ author }}</span>
            <slot name="author-badges" />
          </span>
          <span class="event-card__message"><slot name="message">{{ text }}</slot></span>
        </span>
        <IconChevronRight v-if="!$slots.accessory && !(time && alwaysTime)" class="event-card__transcript-chevron" aria-hidden="true" />
      </Button>
      <div v-if="time || $slots.accessory" class="event-card__transcript-end" :class="{ 'event-card__transcript-end--accessory': $slots.accessory }">
        <time v-if="time" class="event-card__time" :datetime="datetime">{{ time }}</time>
        <slot name="accessory" />
      </div>
    </div>
    <div v-else class="event-card__body" :class="{ 'event-card__body--gift': $slots.accessory }">
      <div class="event-card__head">
        <Button class="event-card__author" variant="ghost" size="sm" :aria-label="authorLabel || author" :aria-description="authorDescription"
          @click="$emit('open-author', $event.currentTarget)">
          <slot name="event-icon" />
          <slot name="avatar" />
          <span v-if="neutral" class="event-card__name">{{ author }}</span>
          <template v-else>{{ author }}</template>
          <slot name="author-badges" />
        </Button>
        <time v-if="time" class="event-card__time" :datetime="datetime">{{ time }}</time>
      </div>
      <Button v-if="$slots.message || text?.trim()" class="event-card__content" variant="ghost" size="sm" :aria-label="messageLabel" :aria-description="messageDescription"
        @click="$emit('select', $event.currentTarget)">
        <span v-if="neutral" class="event-card__message"><slot name="message">{{ text }}</slot></span>
        <slot v-else name="message">{{ text }}</slot>
      </Button>
      <div v-if="$slots.accessory" class="event-card__accessory"><slot name="accessory" /></div>
    </div>
  </article>
</template>
