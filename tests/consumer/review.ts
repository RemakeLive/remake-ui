import { createApp, h, nextTick, ref } from 'vue';
import { CodeEditor, SessionRecoveryDialog } from '@remakelive/ui/advanced';
import { MetricStrip, SlotChart } from '@remakelive/ui/charts';
import '@remakelive/ui/charts.css';

export async function checkReview() {
  const root = document.createElement('div');
  root.style.width = '400px';
  document.body.append(root);
  const editor = ref<InstanceType<typeof CodeEditor>>();
  const text = ref('a');
  const state = ref<'unavailable' | 'expired'>('unavailable');
  const open = ref(false);
  const labels = ['2026-01-01 12:00:00 UTC', '2026-01-02 12:00:00 UTC'];
  const app = createApp({
    render: () => h('div', [
      h(CodeEditor, { ref: editor, modelValue: text.value, 'onUpdate:modelValue': value => text.value = value }),
      h(SessionRecoveryDialog, { open: open.value, state: state.value }),
      h(SlotChart, { label: 'Time', labels, tickIndices: [0, 1], series: [{ label: 'Orders', values: [2, 3] }] }),
      h(MetricStrip, { compact: true, items: [
        { label: 'A', value: 2, values: [1, 2] }, { label: 'B', value: 3, values: [2, 3] },
        { label: 'Orders', value: 6, previous: 3 }, { label: 'Returns', value: 4, previous: 2, values: [null, NaN] },
      ] }),
    ]),
  });
  app.mount(root);
  const failures: string[] = [];
  try {
    const code = editor.value!;
    code.setSelection(1);
    code.replaceSelection('x');
    code.replaceSelection('y');
    await nextTick();
    const history = [text.value];
    for (const action of [code.undo, code.undo, code.redo, code.redo]) {
      action();
      await nextTick();
      history.push(text.value);
    }
    if (history.join() !== 'axy,ax,a,ax,axy') failures.push('undo/redo: ' + history.join());

    const area = root.querySelector('textarea')!;
    const original = 'a\r\nbc';
    text.value = original;
    await nextTick();
    code.setSelection(2, 4, 'backward');
    code.replaceSelection('X');
    code.undo();
    if (text.value !== original) failures.push('undo lost original CRLF');
    if (area.value !== 'a\nbc' || area.selectionStart !== 2 || area.selectionEnd !== 4
      || area.selectionDirection !== 'backward') failures.push('undo deferred document or selection');
    code.redo();
    if (String(text.value) !== 'a\nX') failures.push('redo missed pending edit');
    await nextTick();
    code.undo();
    await nextTick();
    if (text.value !== original || area.selectionStart !== 2 || area.selectionEnd !== 4) {
      failures.push('CRLF selection after flush');
    }
    code.redo();
    code.replaceSelection('!');
    await nextTick();
    if (String(text.value) !== 'a\nX!') failures.push('replacement after redo');
    code.undo();
    code.undo();
    code.replaceSelection('Y');
    await nextTick();
    if (String(text.value) !== 'a\nY') failures.push('replacement after undo');

    open.value = true;
    await nextTick();
    const actions = root.querySelector('dialog footer')!;
    for (const next of ['expired', 'unavailable'] as const) {
      const target = actions.querySelectorAll('button')[1];
      target.focus();
      state.value = next;
      await nextTick();
      await nextTick();
      if (document.activeElement !== target) failures.push(next + ' focus: ' + document.activeElement?.tagName);
    }
    open.value = false;
    await nextTick();

    const ticks = root.querySelectorAll('.rm-chart__ticks > span');
    const overlap = ticks[0].getBoundingClientRect().right - ticks[1].getBoundingClientRect().left;
    if (overlap > 0) failures.push('tick overlap px: ' + overlap);

    const cards = root.querySelectorAll<HTMLElement>('.rm-metrics__card');
    cards[1].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    cards[0].focus();
    await new Promise(resolve => setTimeout(resolve, 320));
    if (cards[0].getAttribute('aria-expanded') !== 'true' || cards[1].getAttribute('aria-expanded') !== 'false') {
      failures.push('delayed hover displaced keyboard focus');
    }
    for (const [index, baseline] of [[2, 3], [3, 2]]) {
      const delta = cards[index].querySelector('.rm-metrics__change')!;
      if (delta.getBoundingClientRect().width <= 1) failures.push('hidden metric change ' + index);
      if (!cards[index].textContent?.includes('Previous ' + baseline)) failures.push('missing baseline ' + index);
    }
  } finally {
    app.unmount();
    root.remove();
  }
  return failures;
}
