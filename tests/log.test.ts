import { describe, expect, test } from 'bun:test';
import { effectScope, h } from 'vue';
import { filterLogEntries, formatLogEntries, logPage, logTime, type LogEntry } from '../src/advanced/ui/log/log-entries';
import { useLogExport } from '../src/advanced/ui/log/use-log-export';
import { createComponentRenderer } from './render-component';

const entries: readonly LogEntry[] = [
  { id: 0, level: 'info', source: 'Media', message: 'Connected', timestamp: 0, fields: [{ label: 'Project', value: 'North' }] },
  { id: 'a b', level: 'error', source: 'Server', message: 'Timeout', requestId: 'req-15', details: { response: 'Missing route' } },
  { id: 2, level: 'warning', source: 'Server', message: 'Retry', repeatCount: 3, lastSeenAt: 'invalid', details: '<script>bad</script>' },
];

describe('log data', () => {
  test('combines filters and searches messages, metadata, fields and JSON details', () => {
    expect(filterLogEntries(entries, { source: 'Server', level: 'error', search: '  mIssINg  ' })).toEqual([entries[1]]);
    expect(filterLogEntries(entries, { level: 'info', search: 'north' })).toEqual([entries[0]]);
    expect(filterLogEntries(entries, { search: 'REQ-15' })).toEqual([entries[1]]);
    expect(filterLogEntries(entries, { search: 'undefined' })).toEqual([]);
    expect(filterLogEntries(entries, { source: 'Media', search: 'retry' })).toEqual([]);
    expect(filterLogEntries(entries, { search: '  ' })).toEqual(entries);
  });

  test('limits newest-first pages without mutating input or losing an expanded row', () => {
    expect(logPage(entries, 1, 1, 0).map(entry => entry.id)).toEqual([0, 2]);
    expect(logPage(entries, 2, 2, 0).map(entry => entry.id)).toEqual([2, 'a b', 0]);
    expect(logPage(entries, -4, 1, 'missing')).toEqual([entries[2]]);
    expect(logPage(entries, Number.NaN, 1)).toHaveLength(3);
    expect(logPage(Array(510).fill(entries[0]), 999, 1)).toHaveLength(500);
    expect(entries[0].id).toBe(0);
    expect(logTime(entries[0])?.getTime()).toBe(0);
    expect(logTime(entries[2])).toBeUndefined();
  });

  test('exports complete matching entries in input order and tolerates circular payloads', () => {
    const filtered = filterLogEntries(entries, { source: 'Server' });
    expect(JSON.parse(formatLogEntries(filtered))).toEqual(entries.slice(1));
    const details: Record<string, unknown> = { text: 'x'.repeat(60_000) };
    details.self = details;
    const items = [{ ...entries[0], details }];
    expect(JSON.parse(formatLogEntries(items))[0].details).toEqual({ text: details.text, self: '[Circular]' });
    expect(filterLogEntries(items, { search: 'absent' })).toHaveLength(0);
  });

  test('offers a manual fallback when download or clipboard access is unavailable', async () => {
    const scope = effectScope();
    const actions = scope.run(() => useLogExport())!;
    try {
      await actions.exportEntries(entries, 'test.json');
      expect(actions.notice.value).toBe('logViewer.downloadFailed');
      expect(JSON.parse(actions.fallback.value)).toEqual(entries);
      await actions.exportEntries([entries[1]]);
      expect(actions.notice.value).toBe('logViewer.copyFailed');
      expect(JSON.parse(actions.fallback.value)).toEqual([entries[1]]);
      actions.resetExport();
      expect(actions.notice.value).toBe('');
      expect(actions.fallback.value).toBe('');
    } finally { scope.stop(); }
  });
});

describe('LogViewer', () => {
  const render = createComponentRenderer();
  const path = '/src/advanced/ui/log/LogViewer.vue';

  test('renders a named newest-first list and defers JSON details until expansion', async () => {
    const html = await render(path, { entries, pageSize: 2, label: 'Project events', maxHeight: 240 });
    expect(html).toContain('aria-label="Project events"');
    expect(html).toContain('aria-label="Search logs"');
    expect(html).toContain('aria-label="Source"');
    expect(html).toContain('max-height:240px');
    expect(html).toContain('Repeated 3 times');
    expect(html).toContain('Show older entries');
    expect(html.indexOf('Retry')).toBeLessThan(html.indexOf('Timeout'));
    expect(html).not.toContain('Connected');
    expect(html).not.toContain('Clear all entries');
    expect(html).not.toContain('base-json__code');
  });

  test('keeps data out of element IDs and escapes expanded JSON', async () => {
    const html = await render(path, { entries, selectedId: 2, source: 'Server', clearable: true, dropped: 4 });
    expect(html).toContain('aria-label="Details for entry 2"');
    expect(html).toContain('aria-label="Clear all entries"');
    expect(html).toContain('aria-label="Copy matching entries"');
    expect(html).toContain('4 earlier entries were discarded.');
    expect(html).toContain('&lt;script&gt;bad&lt;/script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('details-a b');
    expect(html).not.toContain('Connected');
    const controls = Array.from(html.matchAll(/aria-controls="([^"]+-details-\d+)"/g), match => match[1]);
    expect(controls).toHaveLength(2);
    for (const id of controls) expect(html).toContain(`id="${id}"`);
  });

  test('distinguishes hidden selections, empty history and empty filter results', async () => {
    const filtered = await render(path, { entries, selectedId: 0, level: 'error', search: 'no results', copyable: false, downloadable: false });
    expect(filtered).toContain('No entries match these filters.');
    expect(filtered).toContain('The selected entry is hidden by filters.');
    expect(filtered).toContain('Reset filters');
    expect(filtered).not.toContain('Log actions');
    expect(filtered).not.toContain('Connected');
    const empty = await render(path, { entries: [], selectedId: 'gone' });
    expect(empty).toContain('No entries yet.');
    expect(empty).toContain('The selected entry is no longer available.');
  });

  test('lets hosts own filtered actions and metadata while paging and expanding a single entry', async () => {
    const html = await render(path, {
      entries, source: 'Server', pageSize: 1, selectedId: 'a b', copyable: false, downloadable: false,
    }, {
      controls: ({ filtered }: { filtered: LogEntry[] }) => h('div', 'Export ' + filtered.map(entry => entry.id).join(',')),
      meta: ({ entry }: { entry: LogEntry }) => h('span', 'Event ' + entry.id),
      details: ({ entry }: { entry: LogEntry }) => h('p', 'Details ' + entry.id),
    });
    expect(html).toContain('Export a b,2');
    expect(html).toContain('Event 2');
    expect(html).toContain('Event a b');
    expect(html).toContain('Details a b');
    expect(html).toContain('aria-expanded="true"');
    expect(html).not.toContain('Event 0');
    expect(html).not.toContain('Details 2');
    expect(html).not.toContain('Search logs');
    expect(html).not.toContain('Missing route');
  });
});
