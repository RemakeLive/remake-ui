import { describe, expect, test } from 'bun:test';
import { highlightCode } from '../src/advanced/ui/code/highlight-code';
import { pasteText, useCodeHistory } from '../src/advanced/ui/code/code-history';
import { createComponentRenderer } from './render-component';

describe('CodeEditor highlighting', () => {
  test('keeps literal text and handles template delimiters inside quoted strings', () => {
    const code = 'Hola {{ persona.nombre | fallback: "}}" }}\r\n{% if true %}Sí{% endif %}';
    const tokens = highlightCode(code, 'template')!;
    expect(tokens.map(token => token.text).join('')).toBe(code.replace('\r\n', '\n'));
    expect(tokens).toContainEqual({ kind: 'string', text: '"}}"' });
    expect(tokens).toContainEqual({ kind: 'key', text: 'nombre' });
    expect(tokens).toContainEqual({ kind: 'boolean', text: 'true' });
    expect(highlightCode('{"a":1}', 'json')).toContainEqual({ kind: 'key', text: '"a"' });
    expect(highlightCode(code, 'text')).toBeNull();
  });

  test('marks one-based diagnostics without changing text or splitting surrogate pairs', () => {
    const source = 'Hi\r\n{{ first }}\r🙂\n';
    for (const [line, column, expected] of [[2, 4, 'first'], [3, 2, '🙂'], [3, 30, ''], [4, 1, '']] as const) {
      const tokens = highlightCode(source, 'template', { line, column })!;
      expect(tokens.map(token => token.text).join('')).toBe('Hi\n{{ first }}\n🙂\n');
      expect(tokens).toContainEqual({ kind: 'error', text: expected });
    }
    expect(highlightCode(source, 'text', { line: 50, column: 1 })).toBeNull();
  });

  test('falls back to the native editor for large values and token counts', () => {
    expect(highlightCode('x'.repeat(32_001), 'template')).toBeNull();
    expect(highlightCode('{{foo}}'.repeat(2_000), 'template')).toBeNull();
    expect(highlightCode('[]'.repeat(2_500), 'json')).toBeNull();
  });

  test('marks custom syntax without modifying cached tokens or rendering an incomplete overlay', () => {
    const tokens = [{ kind: 'tag', text: '<widget>' }];
    const mark = { line: 1, column: 2 };
    expect(highlightCode('<widget>', 'template', mark, () => tokens)).toContainEqual({ kind: 'error', text: 'widget' });
    expect(tokens).toEqual([{ kind: 'tag', text: '<widget>' }]);
    expect(highlightCode('<widget>!', 'template', mark, () => tokens)).toBeNull();
  });
});

describe('CodeEditor history', () => {
  const state = (value: string, start = value.length, end = start) => ({ value, start, end });
  test('undo restores the first snapshot of a continuous typing group and redo restores the selection', () => {
    const history = useCodeHistory();
    history.record(state(''), state('a'), 'insertText', 10);
    history.record(state('a'), state('ab'), 'insertText', 100);
    const selected = state('ab', 0, 2);
    expect(history.move(selected, false)).toEqual(state(''));
    expect(history.canUndo.value).toBe(false);
    expect(history.move(state(''), true)).toEqual(selected);
    expect(history.canRedo.value).toBe(false);
  });

  test('toolbar paste respects textarea line endings, maxlength and Unicode boundaries', () => {
    expect(pasteText('a\r\nb\rc', -1, 0)).toBe('a\nb\nc');
    expect(pasteText('123456789', 5, 2)).toBe('123');
    expect(pasteText('🙂!', 5, 4)).toBe('');
    expect(pasteText('🙂!', 5, 3)).toBe('🙂');
    expect(pasteText('abc', 0, 0)).toBe('');
  });

  test('preserves one undo and redo for oversized documents, including a backward selection', () => {
    const history = useCodeHistory();
    const large = { ...state('a'.repeat(2_000_001), 2, 10), direction: 'backward' as const };
    history.record(state(''), large, 'paste');
    history.record(large, state('b'), 'insertText');
    expect(history.move(state('b'), false)).toBe(large);
    expect(history.canUndo.value).toBe(false);
    expect(history.move(large, true)?.value).toBe('b');
    expect(history.move(state('b'), false)).toBe(large);
  });

  test('a completed composition is isolated from adjacent typing', () => {
    const history = useCodeHistory();
    history.record(state(''), state('a'), 'insertText', 0);
    history.record(state('a'), state('a日本'), 'composition', 1);
    history.record(state('a日本'), state('a日本b'), 'insertText', 2);
    expect(history.move(state('a日本b'), false)).toEqual(state('a日本'));
    expect(history.move(state('a日本'), false)).toEqual(state('a'));
  });

  test('breaks groups on navigation, clipboard actions and delayed input, and clears stale redo', () => {
    const history = useCodeHistory();
    history.record(state(''), state('a'), 'insertText', 0);
    history.record(state('a', 0), state('ba', 1), 'insertText', 20);
    history.record(state('ba', 1), state('bca', 2), 'insertText', 900);
    history.record(state('bca', 1, 3), state('b'), 'cut', 950);
    expect(history.move(state('b'), false)).toEqual(state('bca', 1, 3));
    expect(history.move(state('bca'), false)).toEqual(state('ba', 1));
    expect(history.move(state('ba'), false)).toEqual(state('a', 0));
    history.record(state('a'), state('x'), 'paste');
    expect(history.canRedo.value).toBe(false);
    history.clear();
    expect(history.canUndo.value).toBe(false);
  });
});

describe('CodeEditor rendering', () => {
  const render = createComponentRenderer();
  const component = '/src/advanced/ui/code/CodeEditor.vue';

  test('escapes source and diagnostics and associates the diagnostic and existing hint with the textarea', async () => {
    const html = await render(component, {
      modelValue: '{{ unsafe }}\n</textarea><img>', 'aria-describedby': 'help', ariaLabel: 'Example', name: 'draft',
      errorMark: { line: 1, column: 4, message: '<svg onload="alert()">' },
    });
    expect(html).not.toContain('<img>');
    expect(html).not.toContain('<svg onload');
    expect(html).toContain('rm-code-editor__mark">unsafe</span>');
    const errorId = html.match(/<p[^>]* id="([^"]+)"/)?.[1];
    expect(errorId).toBeTruthy();
    const area = html.match(/<textarea[^>]*>/)?.[0];
    expect(area).toContain('aria-label="Example"');
    expect(area).toContain('name="draft"');
    expect(area).toContain('aria-invalid="true"');
    expect(area).toContain(`aria-describedby="help ${errorId}"`);
  });

  test('locks editing controls and keeps the full native text when highlighting is disabled', async () => {
    const html = await render(component, { modelValue: 'data', language: 'text', disabled: true });
    expect(html.match(/<button[^>]* disabled\b/g)).toHaveLength(5);
    expect(html).toMatch(/<textarea[^>]* disabled\b[^>]*>data<\/textarea>/);
    expect(html).not.toContain('<pre');
  });
});
