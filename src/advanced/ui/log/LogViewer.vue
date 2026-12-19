<script setup lang="ts" generic="Entry extends LogEntry">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue';
import Button from '../../../Button.vue';
import SearchInput from '../../../SearchInput.vue';
import ComboBox from '../../../fields/ComboBox.vue';
import IconButton from '../button/BaseIconButton.vue';
import JsonView from '../json/BaseJsonView.vue';
import IconChevronDown from '../../../../packages/icons/icons/IconChevronDown.vue';
import IconChevronRight from '../../../../packages/icons/icons/IconChevronRight.vue';
import IconCopy from '../../../../packages/icons/icons/IconCopy.vue';
import IconDownload from '../../../../packages/icons/icons/IconDownload.vue';
import IconTrash from '../../../../packages/icons/icons/IconTrash.vue';
import { cachedDateTimeFormat } from '../../lib/intl';
import { useUiLocale } from '../../locale';
import { detailLimits, filterLogEntries, logLevels, logPage, logTime, type LogEntry, type LogLevel } from './log-entries';
import { useLogExport } from './use-log-export';

const props = withDefaults(defineProps<{
  /** Oldest first. Copy and download include every enumerable field of matching entries. */
  entries: readonly Entry[];
  label?: string;
  /** Entries added by each request for older rows, clamped to 1–500. */
  pageSize?: number;
  /** Height of the scrollable list, in pixels or a CSS length. */
  maxHeight?: number | string;
  /** Earlier entries discarded by the host. */
  dropped?: number;
  copyable?: boolean;
  downloadable?: boolean;
  filename?: string;
  /** Show the button that requests clearing the entire log. The host owns the entries. */
  clearable?: boolean;
}>(), {
  pageSize: 100, maxHeight: '24rem', dropped: 0,
  copyable: true, downloadable: true, filename: 'logs.json', clearable: false,
});

const search = defineModel<string>('search', { default: '' });
const source = defineModel<string>('source', { default: '' });
const level = defineModel<LogLevel | ''>('level', { default: '' });
const selectedId = defineModel<string | number | null>('selectedId', { default: null });
const emit = defineEmits<{ clear: [] }>();
const { t, locale } = useUiLocale();
const { notice, fallback, exportEntries, resetExport } = useLogExport();
const id = useId();
const pages = ref(1);
const searchInput = useTemplateRef('searchInput');
const list = useTemplateRef('list');
const maxHeight = computed(() => typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight);
const timeFormat = computed(() => cachedDateTimeFormat(locale.value, { timeStyle: 'medium', hourCycle: 'h23' }));
const active = computed(() => Boolean(search.value.trim() || source.value || level.value));

const sourceOptions = computed(() => {
  const sources = new Set(props.entries.map(entry => entry.source));
  if (source.value) sources.add(source.value);
  sources.delete('');
  return [
    { value: '', label: t('logViewer.allSources') },
    ...Array.from(sources).sort().map(value => ({ value, label: value })),
  ];
});

// Level counts reflect the other filters, so switching directly between levels stays useful.
const matches = computed(() => filterLogEntries(props.entries, { source: source.value, search: search.value }));
const levels = computed(() => {
  const available = new Set(props.entries.map(entry => entry.level));
  const counts = new Map<LogLevel, number>();
  for (const entry of matches.value) counts.set(entry.level, (counts.get(entry.level) ?? 0) + 1);
  return logLevels
    .filter(key => available.has(key) || level.value === key)
    .map(key => ({ key, count: counts.get(key) ?? 0 }));
});
const filtered = computed(() => level.value ? matches.value.filter(entry => entry.level === level.value) : matches.value);
const visible = computed(() => logPage(filtered.value, props.pageSize, pages.value, selectedId.value)
  .map(entry => ({ entry, time: logTime(entry) })));
const selectionStatus = computed(() => {
  if (selectedId.value == null || visible.value.some(({ entry }) => entry.id === selectedId.value)) return '';
  return props.entries.some(entry => entry.id === selectedId.value) ? 'hidden' : 'missing';
});

watch([search, source, level, () => props.pageSize], () => { pages.value = 1; });
// An export fallback contains the complete previous log. Invalidate it when the source or permissions change.
watch([filtered, () => props.copyable, () => props.downloadable], resetExport);
watch(() => props.entries.length, count => {
  if (!count) {
    selectedId.value = null;
    pages.value = 1;
  }
});

function resetFilters(): void {
  search.value = '';
  source.value = '';
  level.value = '';
  searchInput.value?.focus();
}

async function loadMore(): Promise<void> {
  const lastId = visible.value.at(-1)?.entry.id;
  pages.value += 1;
  await nextTick();
  // New rows might otherwise appear below the scrollport while the button loses focus.
  const previous = visible.value.findIndex(({ entry }) => entry.id === lastId);
  list.value?.children[previous + 1]?.querySelector('button')?.focus();
}
</script>

<template>
  <section class="log-viewer" :aria-label="label ?? t('logViewer.title')">
    <slot name="controls" :filtered="filtered" :levels="levels" :selection-status="selectionStatus">
      <div class="log-viewer__tools">
        <SearchInput
          ref="searchInput"
          v-model="search"
          class="log-viewer__search"
          :label="t('logViewer.search')"
          :placeholder="t('logViewer.search')"
          :clear-label="t('logViewer.clearSearch')"
        />
        <ComboBox
          class="log-viewer__source"
          :model-value="source"
          :options="sourceOptions"
          :aria-label="t('logViewer.source')"
          @update:model-value="source = $event ?? ''"
        />
        <div v-if="copyable || downloadable || clearable" class="log-viewer__actions" role="group" :aria-label="t('logViewer.actions')">
          <IconButton
            v-if="copyable"
            :label="t(active ? 'logViewer.copyFiltered' : 'logViewer.copyAll')"
            :disabled="!filtered.length"
            @click="exportEntries(filtered)"
          ><IconCopy /></IconButton>
          <IconButton
            v-if="downloadable"
            :label="t('logViewer.download')"
            :disabled="!filtered.length"
            @click="exportEntries(filtered, filename)"
          ><IconDownload /></IconButton>
          <IconButton
            v-if="clearable"
            :label="t('logViewer.clear')"
            :disabled="!entries.length"
            variant="danger"
            @click="emit('clear')"
          ><IconTrash /></IconButton>
        </div>
      </div>

      <div v-if="levels.length || active" class="log-viewer__filters" role="group" :aria-label="t('logViewer.levels')">
        <button class="log-viewer__level" type="button" :aria-pressed="!level" @click="level = ''">
          {{ t('logViewer.allLevels') }} <span>{{ matches.length }}</span>
        </button>
        <button
          v-for="item in levels"
          :key="item.key"
          type="button"
          class="log-viewer__level"
          :aria-pressed="level === item.key"
          @click="level = level === item.key ? '' : item.key"
        >
          <i aria-hidden="true" :class="['log-viewer__dot', 'log-viewer__dot--' + item.key]" />
          {{ t('logViewer.' + item.key) }} <span>{{ item.count }}</span>
        </button>
        <Button v-if="active" size="sm" variant="ghost" @click="resetFilters">{{ t('logViewer.reset') }}</Button>
      </div>
      <p class="log-viewer__summary" role="status">
        <template v-if="filtered.length">{{ t('logViewer.results', { shown: visible.length, count: filtered.length }) }}</template>
        <template v-else>{{ t(entries.length ? 'logViewer.noMatches' : 'logViewer.empty') }}</template>
        <span v-if="dropped > 0">{{ t('logViewer.dropped', { count: dropped }) }}</span>
        <span v-if="selectionStatus">{{ t('logViewer.' + selectionStatus) }}</span>
      </p>
    </slot>
    <div role="status" class="log-viewer__notice" :class="{ 'log-viewer__notice--error': fallback || notice === 'logViewer.formatFailed' }">
      <template v-if="notice">{{ t(notice) }}</template>
    </div>
    <textarea
      v-if="fallback"
      class="log-viewer__fallback"
      readonly
      rows="4"
      :value="fallback"
      :aria-label="t('logViewer.manualCopy')"
      @focus="($event.target as HTMLTextAreaElement).select()"
    />

    <ol v-if="visible.length" ref="list" class="log-viewer__list" :style="{ maxHeight }">
      <li v-for="({ entry, time }, index) in visible" :key="entry.id" class="log-viewer__item">
        <button
          type="button"
          class="log-viewer__row"
          :aria-expanded="selectedId === entry.id"
          :aria-controls="`${id}-details-${index}`"
          @click="selectedId = selectedId === entry.id ? null : entry.id"
        >
          <IconChevronDown v-if="selectedId === entry.id" />
          <IconChevronRight v-else />
          <slot name="meta" :entry="entry" :time="time" :formatted-time="time ? timeFormat.format(time) : ''">
            <span class="log-viewer__meta">
              <span class="log-viewer__severity">
                <i aria-hidden="true" :class="['log-viewer__dot', 'log-viewer__dot--' + entry.level]" />
                {{ t('logViewer.' + entry.level) }}
              </span>
              <time v-if="time" :datetime="time.toISOString()">{{ timeFormat.format(time) }}</time>
              <span class="log-viewer__origin">{{ entry.source }}</span>
              <span v-if="entry.repeatCount && entry.repeatCount > 1" :aria-label="t('logViewer.repeated', { count: entry.repeatCount })">
                ×{{ entry.repeatCount }}
              </span>
            </span>
          </slot>
          <span class="log-viewer__message">{{ entry.message }}</span>
        </button>
        <div v-show="selectedId === entry.id" :id="`${id}-details-${index}`" class="log-viewer__details">
          <slot v-if="selectedId === entry.id" name="details" :entry="entry">
            <JsonView
              :value="entry"
              :label="t('logViewer.details', { id: entry.id })"
              v-bind="detailLimits"
              switchable
              :copyable="false"
              :max-height="240"
            />
            <Button v-if="copyable" size="sm" @click="exportEntries([entry])">
              <template #icon><IconCopy /></template>
              {{ t('logViewer.copyEntry') }}
            </Button>
          </slot>
        </div>
      </li>
    </ol>
    <Button v-if="visible.length < filtered.length" class="log-viewer__more" variant="ghost" @click="loadMore">
      {{ t('logViewer.loadMore') }}
    </Button>
  </section>
</template>
