<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue';
import { useSplitAttrs } from '../../../fields/use-split-attrs';
import { useUiLocale } from '../../locale';
import BaseButton from '../../../Button.vue';
import BaseIconButton from '../button/BaseIconButton.vue';
import EditorHistoryControls from '../editor/EditorHistoryControls.vue';
import IconCopy from '../../../../packages/icons/icons/IconCopy.vue';
import IconCheck from '../../../../packages/icons/icons/IconCheck.vue';
import { useCopyFeedback } from '../json/use-json-copy';
import { pasteText, useCodeHistory, type EditorSnapshot } from './code-history';
import { highlightCode, type CodeEditorLanguage, type CodeEditorDiagnostic, type CodeEditorTokenizer } from './highlight-code';

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<{
  rows?: number;
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  language?: CodeEditorLanguage;
  /** Override the built-in tokenizer for a custom syntax. Return null to use native text. */
  tokenize?: CodeEditorTokenizer;
  errorMark?: CodeEditorDiagnostic | null;
}>(), { rows: 16, language: 'template', errorMark: null });
const model = defineModel<string>({ default: '' });
const { t } = useUiLocale();
const { rootAttrs, controlAttrs } = useSplitAttrs();
const errorId = useId();
const input = useTemplateRef('input');
const highlight = useTemplateRef('highlight');
const composing = ref(false);
const locked = computed(() => props.disabled || props.readonly || composing.value);
const tokens = computed(() => composing.value ? null : highlightCode(model.value, props.language, props.errorMark, props.tokenize));
const inputAttrs = computed(() => props.errorMark
  ? { ...controlAttrs.value, 'aria-invalid': true }
  : controlAttrs.value);
const describedBy = computed(() => [
  controlAttrs.value['aria-describedby'], props.errorMark && errorId,
].filter(Boolean).join(' ') || undefined);

const { record, move, clear, canUndo, canRedo } = useCodeHistory();
const hasSelection = ref(false);
const { copied, failed, copy } = useCopyFeedback();
const busy = ref(false);
const pasteFailed = ref(false);
let before: EditorSnapshot | undefined;
let inputType = '';
let localValue = model.value;

function selection() {
  const area = input.value;
  return area ? { start: area.selectionStart, end: area.selectionEnd } : null;
}
function trackSelection(): void {
  const range = selection();
  hasSelection.value = !!range && range.start !== range.end;
}
// The textarea normalizes CRLF, and the model prop can lag a synchronous edit.
function snapshot(value = localValue): EditorSnapshot {
  const range = selection() ?? { start: value.length, end: value.length };
  return { value, ...range, direction: input.value?.selectionDirection };
}
function setSelection(start: number, end = start, direction?: EditorSnapshot['direction']): void {
  input.value?.setSelectionRange(start, end, direction);
  trackSelection();
}
function write(value: string): void {
  localValue = value;
  model.value = value;
  pasteFailed.value = false;
}
function restore(state: EditorSnapshot): void {
  const area = input.value;
  if (area && area.value !== state.value) area.value = state.value;
  setSelection(state.start, state.end, state.direction);
  write(state.value);
  void nextTick(() => {
    if (model.value !== state.value || props.disabled) return;
    input.value?.focus();
    syncScroll();
  });
}
function undo(): void { applyHistory(false); }
function redo(): void { applyHistory(true); }
function applyHistory(forward: boolean): void {
  if (locked.value) return;
  const target = move(snapshot(), forward);
  if (target) restore(target);
}
function onKeydown(event: KeyboardEvent): void {
  if (locked.value || event.defaultPrevented || event.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
  const key = event.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  event.preventDefault();
  applyHistory(key === 'y' || event.shiftKey);
}
function onBeforeInput(event: InputEvent): void {
  if (locked.value || event.defaultPrevented) return;
  if (event.cancelable && (event.inputType === 'historyUndo' || event.inputType === 'historyRedo')) {
    event.preventDefault();
    applyHistory(event.inputType === 'historyRedo');
    return;
  }
  before = snapshot();
  inputType = event.inputType;
}
function startComposition(): void {
  before = snapshot();
  inputType = 'composition';
  composing.value = true;
}

// Vue defers native v-model updates until IME composition has committed.
const draft = computed({
  get: () => model.value,
  set(value: string) {
    // Vue holds the composing DOM value even if the parent replaces the document.
    // Discard that pending commit when the external update invalidated its snapshot.
    if (props.disabled || props.readonly || (composing.value && !before)) {
      if (input.value) input.value.value = model.value;
      return;
    }
    record(before ?? snapshot(), snapshot(value), inputType);
    before = undefined;
    inputType = '';
    write(value);
    trackSelection();
  },
});

watch(model, value => {
  // Replacing a document externally starts a new undo history.
  if (localValue !== value) {
    clear();
    before = undefined;
    inputType = '';
    hasSelection.value = false;
    pasteFailed.value = false;
    localValue = value;
  }
});

/** Insert a snippet as a single undoable edit, preserving the original selection for undo. */
function replaceSelection(text: string): void {
  const area = input.value;
  if (!area || locked.value) return;
  const state = snapshot();
  const retained = area.value.length - (state.end - state.start);
  const replacement = pasteText(text, area.maxLength, retained);
  if (text && !replacement) return;
  area.setRangeText(replacement, state.start, state.end, 'end');
  const next = snapshot(area.value);
  record(state, next, 'insertReplacementText');
  restore(next);
}

async function clipboard(action: 'copy' | 'cut' | 'paste'): Promise<void> {
  const area = input.value;
  if (!area || busy.value || props.disabled || composing.value || (props.readonly && action !== 'copy')) return;
  const state = snapshot();
  const text = area.value;
  busy.value = true;
  pasteFailed.value = false;
  try {
    let replacement = '';
    if (action === 'paste') {
      try { replacement = await navigator.clipboard.readText(); }
      catch { pasteFailed.value = true; return; }
      if (!replacement) return;
    } else {
      if (state.start === state.end) return;
      await copy(text.slice(state.start, state.end));
      if (action === 'copy' || !copied.value) return;
    }
    // Permissions can take time. Never overwrite a subsequent edit or selection.
    if (locked.value || area !== input.value || text !== area.value || state.value !== model.value
      || state.start !== area.selectionStart || state.end !== area.selectionEnd) return;
    replaceSelection(replacement);
  } finally {
    busy.value = false;
  }
}

function syncScroll(): void {
  const area = input.value;
  const pre = highlight.value;
  if (!area || !pre) return;
  pre.style.width = area.clientWidth + 'px';
  pre.style.height = area.clientHeight + 'px';
  pre.scrollTop = area.scrollTop;
  pre.scrollLeft = area.scrollLeft;
}
let observer: ResizeObserver | undefined;
watch([tokens, () => props.rows], syncScroll, { flush: 'post' });
onMounted(() => {
  if (input.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(syncScroll);
    observer.observe(input.value);
  }
  syncScroll();
});
onBeforeUnmount(() => observer?.disconnect());

defineExpose({
  focus: () => input.value?.focus(),
  select: () => input.value?.select(),
  selection, setSelection, replaceSelection, undo, redo,
});
</script>

<template>
  <div class="rm-code-editor" v-bind="rootAttrs">
    <div class="rm-code-editor__tools" role="group" :aria-label="t('codeEditor.tools')">
      <EditorHistoryControls
        :can-undo="canUndo" :can-redo="canRedo" :disabled="locked"
        :undo-label="t('codeEditor.undo')" :redo-label="t('codeEditor.redo')"
        @undo="undo" @redo="redo"
      />
      <BaseButton
        class="rm-code-editor__cut"
        size="sm" variant="ghost" :disabled="locked || busy || !hasSelection"
        @click="clipboard('cut')"
      >{{ t('codeEditor.cut') }}</BaseButton>
      <BaseIconButton
        size="sm" :label="t('common.copy')" :disabled="disabled || busy || !hasSelection || composing"
        @click="clipboard('copy')"
      >
        <IconCheck v-if="copied" />
        <IconCopy v-else />
      </BaseIconButton>
      <BaseButton
        size="sm" variant="ghost" :disabled="locked || busy"
        @click="clipboard('paste')"
      >{{ t('codeEditor.paste') }}</BaseButton>
    </div>
    <div
      class="rm-json-editor"
      :class="{ 'rm-json-editor--highlighted': tokens, 'rm-json-editor--invalid': errorMark, 'rm-json-editor--disabled': disabled }"
    >
      <pre v-if="tokens" ref="highlight" class="rm-json-editor__highlight" aria-hidden="true"><span v-for="(token, index) in tokens" :key="index" :class="token.kind === 'error' ? 'rm-code-editor__mark' : 'rm-json-token--' + (token.kind ?? 'plain')">{{ token.text }}</span></pre>
      <textarea
        ref="input"
        v-model="draft"
        v-bind="inputAttrs"
        class="rm-json-editor__input"
        :rows="rows"
        :placeholder="placeholder"
        :aria-label="ariaLabel ?? t('codeEditor.label')"
        :aria-describedby="describedBy"
        :disabled="disabled"
        :readonly="readonly"
        wrap="off" spellcheck="false" autocapitalize="off" autocorrect="off"
        @scroll="syncScroll"
        @select="trackSelection"
        @selectionchange="trackSelection"
        @beforeinput="onBeforeInput"
        @keydown="onKeydown"
        @compositionstart="startComposition"
        @compositionend="composing = false"
        @change="composing = false"
      />
    </div>
    <p v-if="errorMark" :id="errorId" class="rm-code-editor__error" role="status">
      {{ t('codeEditor.diagnostic', { line: errorMark.line, column: errorMark.column }) }}
      {{ errorMark.message }}
    </p>
    <span role="status" :class="failed || pasteFailed ? 'rm-code-editor__error' : 'base-json__status'">
      {{ pasteFailed ? t('codeEditor.pasteFailed') : failed ? t('jsonView.copyFailed') : copied ? t('common.copied') : '' }}
    </span>
  </div>
</template>
