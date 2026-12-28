import { expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

const render = createComponentRenderer();

test('adaptive tables keep native cells, selected rows and sortable headers', async () => {
  const html = await render('/src/components/AdaptiveDataTable.vue', {
    rows: [{ id: 'luna', points: 25 }],
    columns: [
      { key: 'id', label: 'Viewer' },
      { key: 'points', label: 'Points', sortable: true, width: '100px', compactWidth: '80px' },
    ],
    rowKey: (row: { id: string }) => row.id,
    selectable: true,
    selected: 'luna',
    sort: { key: 'points', direction: 'desc' },
    ariaLabel: 'Leaderboard',
  });
  expect(html).toContain('role="grid"');
  expect(html).toContain('role="region" aria-label="Leaderboard"');
  expect(html).toContain('aria-sort="descending"');
  expect(html).toContain('data-row-id="luna" aria-selected="true"');
  expect(html).toContain('width:100px');
});

test('data filters expose named search and action slots and a result count', async () => {
  const html = await render('/src/components/DataFilterBar.vue', { label: 'Filters', count: '2 results' }, {
    search: () => 'Search control',
    default: () => 'Category control',
    actions: () => 'Reset control',
  });
  expect(html).toContain('role="group" aria-label="Filters"');
  expect(html).toContain('Search control');
  expect(html).toContain('Category control');
  expect(html).toContain('Reset control');
  expect(html).toContain('2 results');
});

test('date presets show a closed custom trigger only for the custom selection', async () => {
  const path = '/src/components/DateRangePresets.vue';
  const props = {
    options: [{ value: 'week', label: 'Week' }, { value: 'custom', label: 'Custom' }],
    customValue: 'custom',
    ariaLabel: 'Range',
    customLabel: 'Custom',
    fromLabel: 'From',
    toLabel: 'To',
    start: '2026-12-01',
    end: '2026-12-21',
  };
  const preset = await render(path, { ...props, modelValue: 'week' });
  expect(preset).toContain('data-sizing="auto"');
  expect(preset).not.toContain('rm-date-range-presets__trigger');
  const custom = await render(path, { ...props, modelValue: 'custom', compact: true });
  expect(custom).toContain('data-mode="compact"');
  expect(custom).toContain('aria-expanded="false" aria-haspopup="dialog"');
  expect(custom).toContain('2026-12-01 – 2026-12-21');
  expect(custom).not.toContain('role="dialog"');
});

test('settings sections associate the heading and description with independently slotted actions and rows', async () => {
  const html = await render('/src/primitives/SettingsSection.vue', { title: 'Appearance' }, {
    icon: () => 'Palette',
    description: () => 'Customize your workspace',
    actions: () => 'Reset',
    default: () => 'Theme picker',
    footer: () => 'Save settings',
  });
  const titleId = html.match(/aria-labelledby="([^"]+)"/)?.[1];
  const descriptionId = html.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(titleId).toBeTruthy();
  expect(descriptionId).toBeTruthy();
  expect(html).toContain('<h2 id="' + titleId + '"');
  expect(html).toContain('id="' + descriptionId + '"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain('Appearance');
  expect(html).toContain('Customize your workspace');
  expect(html).toContain('Reset');
  expect(html).toContain('Theme picker');
  expect(html).toContain('Save settings');
});

test('settings sections omit unused controls and description references', async () => {
  const html = await render('/src/primitives/SettingsSection.vue', { title: 'General' });
  expect(html).not.toContain('aria-describedby');
  expect(html).not.toContain('rm-settings-section__actions');
  expect(html).not.toContain('<footer');
});

test('settings rows link rich help to the control and keep the detail area separate', async () => {
  const html = await render('/src/primitives/SettingsRow.vue', { label: 'Language', for: 'language' }, {
    icon: () => 'Globe',
    description: () => 'Used across the app',
    default: () => 'Language picker',
    details: () => 'More languages',
  });
  expect(html).toContain('for="language"');
  expect(html).toContain('Used across the app');
  expect(html).toContain('aria-describedby="setting-description-');
  expect(html).toContain('Language picker');
  expect(html).toContain('settings-row__details');
  expect(html).toContain('More languages');
});
