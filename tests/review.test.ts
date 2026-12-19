import { describe, expect, test } from 'bun:test';
import { compactRecord, reviewFields, reviewStatus } from '../src/advanced/ui/review/review';
import { createComponentRenderer } from './render-component';

describe('Change review data', () => {
  test('distinguishes missing documents from null, primitives and empty containers', () => {
    expect(reviewStatus(undefined, null)).toBe('added');
    expect(reviewStatus(null, undefined)).toBe('deleted');
    expect(reviewStatus('', false)).toBe('modified');
    expect(reviewFields(false, 0).fields).toEqual([{ key: '', before: false, after: 0, status: 'modified' }]);
    expect(reviewFields({}, { colors: [], labels: {} }).fields.map(field => field.key)).toEqual(['colors', 'labels']);
  });

  test('keeps arrays atomic and field paths unambiguous without inherited keys', () => {
    const before = JSON.parse('{"__proto__":"text","a.b":1,"a":{"b":2},"":false,"array":[{"x":1,"y":2}]}');
    const after = { 'a.b': 2, a: { b: 1 }, array: [{ y: 2, x: 1 }], toString: 3 };
    const { fields } = reviewFields(before, after);
    expect(Object.fromEntries(fields.map(field => [field.key, field.status]))).toEqual({
      '["a.b"]': 'modified', 'a.b': 'modified', '[""]': 'deleted', ['__proto__']: 'deleted',
      toString: 'added', array: 'unchanged',
    });
    expect(fields.at(-1)?.status).toBe('unchanged');
  });

  test('limits the number of rows and handles circular data without unbounded recursion', () => {
    const loop: Record<string, unknown> = {};
    loop.loop = loop;
    expect(reviewFields({}, loop).truncated).toBe(true);
    const result = reviewFields(undefined, { first: 1, second: 2 }, 1);
    expect(result.fields).toHaveLength(1);
    expect(result.truncated).toBe(true);
    expect(reviewFields(undefined, { first: 1 }, 1).truncated).toBe(false);
  });

  test('counts displayed changes independently of hidden, unchanged fields', () => {
    const left = { a: 1, b: { enabled: true }, c: [1] };
    const right = { a: 1, b: { enabled: false }, c: [1] };
    expect(reviewFields(left, right, 1, false)).toEqual({
      fields: [{ key: 'b.enabled', before: true, after: false, status: 'modified' }],
      truncated: false,
    });
    expect(reviewFields(left, { ...right, d: 1 }, 1, false).truncated).toBe(true);
    const wide = Object.fromEntries(Array.from({ length: 10_001 }, (_, index) => [index, true]));
    expect(reviewFields(wide, { ...wide, changed: 1 }, 1, false).truncated).toBe(true);
  });

  test('matches JSON property serialization and retains added effectively empty records', () => {
    const keyed = { toJSON(key: string) { return key; } };
    expect(reviewFields({ name: keyed }, { name: 'name' }).fields[0].status).toBe('unchanged');
    const callable = Object.assign(() => 1, { toJSON: Object.assign((key: string) => key, { call: null }) });
    expect(reviewFields({ name: callable }, { name: 'name' }).fields[0].status).toBe('unchanged');
    const hidden = Object.defineProperty({}, 'name', { value: 'private' });
    expect(reviewFields(hidden, { name: 'visible' }).fields[0]).toMatchObject({ before: undefined, status: 'added' });
    const empty = { foo: undefined, bar: Symbol('bar') };
    expect(reviewFields(undefined, empty, 1, false).fields).toEqual([
      { key: '', before: undefined, after: empty, status: 'added' },
    ]);
    const items = [1, null, 2];
    Object.defineProperty(items, '1', { get() { throw Error('unavailable'); } });
    expect(compactRecord(items).value).toEqual([1, 2]);
  });

  test('removes only nulls and empty containers, preserves keys and leaves the input intact', () => {
    const original = JSON.parse('{"__proto__":0,"a":{"empty":[]},"list":[null,{},[false,0,""],[]]}');
    const result = compactRecord(original);
    expect(result).toEqual({ skipped: false, value: { ['__proto__']: 0, list: [[false, 0, '']] } });
    expect(original.list).toHaveLength(4);
    expect(compactRecord({ nested: [null, {}] }).value).toEqual({});
    expect(compactRecord(null).value).toBeNull();
    const large = Array(10_001).fill(null);
    expect(compactRecord(large).skipped).toBe(true);
    expect(compactRecord(large).value).toBe(large);
  });
});

describe('Review components', () => {
  const render = createComponentRenderer();
  const review = '/src/advanced/ui/review/ChangeReview.vue';
  const inspector = '/src/advanced/ui/review/JsonRecordInspector.vue';
  const items = [
    { id: 'edit key', title: 'Update', before: { key: 'private', num: 1 }, after: { key: 'private', num: 2 } },
    { id: 'add', title: 'New record', after: { name: 'Alice' }, editable: true, count: 3 },
    { id: 'same', title: 'Unchanged record', before: [1], after: [1] },
  ];

  test('sorts rows, hides unchanged records and lazily renders only the open fields', async () => {
    const html = await render(review, { items, initiallyOpen: ['edit key'] });
    expect(html.indexOf('New record')).toBeLessThan(html.indexOf('Update'));
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-label="Record name"');
    expect(html).toContain('×3');
    expect(html).toContain('num');
    expect(html).not.toMatch(/private|Alice|Unchanged record/);
    const id = html.match(/aria-expanded="true" aria-controls="([^"]+)"/)?.[1];
    expect(html).toContain(`id="${id}"`);
    expect(id).not.toContain(' ');
  });

  test('keeps totals for filtered cards without rendering their contents or announcing no changes', async () => {
    const hidden = { id: 'hidden', title: 'Hidden title', after: { text: 'hidden body' }, hidden: true, count: 4 };
    const html = await render(review, { items: [hidden], initiallyOpen: ['hidden'], showUnchanged: true });
    expect(html).toContain('Added <strong>4</strong>');
    expect(html).not.toMatch(/Hidden title|hidden body|change-review__card|No changes to review|No records to review/);
  });

  test('shows identical documents in code mode when unchanged lines are requested', async () => {
    const data = { message: 'unchanged payload' };
    const html = await render(review, {
      items: [{ id: 'same', title: 'Same record', before: data, after: data }],
      initiallyOpen: ['same'], mode: 'code', showUnchanged: true,
    });
    expect(html).toContain('unchanged payload');
  });

  test('renders the first visible difference within a one-row budget and bounds long keys', async () => {
    const fields = await render(review, { items, initiallyOpen: ['edit key'], maxLines: 1 });
    expect(fields).toContain('change-review__key">num</span>');
    const long = await render(review, {
      items: [{ id: 'a', title: 'Long', after: { enormousKey: 42 } }], initiallyOpen: ['a'], maxChars: 4,
    });
    expect(long).toContain('change-review__key">eno…</span>');
    expect(long).not.toContain('enormousKey');
  });

  test('renders split fields, the JSON comparison and the empty state', async () => {
    const props = { items, initiallyOpen: ['edit key'], showUnchanged: true, layout: 'side-by-side' };
    const fields = await render(review, props);
    expect(fields).toContain('change-review__fields--split');
    expect(fields).toContain('private');
    expect(fields).toContain('Unchanged record');
    const code = await render(review, { ...props, mode: 'code', maxLines: 1 });
    expect(code).toContain('base-json-diff__split');
    expect(code).toContain('Only part of the document is shown.');
    expect(await render(review, { items: [] })).toContain('No records to review');
  });

  test('clamps the requested index, preserves explicit null and handles missing data', async () => {
    const records = [{ label: 'First', value: null }, { label: 'Last' }];
    const first = await render(inspector, { records, index: -2 });
    expect(first).toContain('aria-label="Previous record" disabled');
    expect(first).toContain('json-token--null');
    expect(first).toContain('aria-keyshortcuts="ArrowLeft ArrowRight Home End"');
    const last = await render(inspector, { records, index: 50, back: true });
    expect(last).toContain('aria-label="Next record" disabled');
    expect(last).toContain('Back to list');
    expect(last).toContain('This record has no data.');
    const empty = await render(inspector, { records: [] });
    expect(empty).toContain('0 / 0');
    expect(empty).not.toContain('aria-keyshortcuts');
    expect(empty).toContain('No records to inspect');
  });

  test('honors compaction, view limits and the copy control', async () => {
    const records = [{ value: { keep: 0, skip: [] }, label: '<script>test</script>' }];
    const html = await render(inspector, { records, compact: true, copyable: false });
    expect(html).toContain('keep');
    expect(html).not.toMatch(/skip|Copy JSON|<script>/);
    expect(await render(inspector, { records, maxLines: 1 })).toContain('Only part of the document is shown.');
  });
});
