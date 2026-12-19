import { describe, expect, test } from 'bun:test';
import { nextTick, reactive } from 'vue';
import { conditionIssue, conditionOperators, conditionRule, type ConditionField } from '../src/advanced/ui/settings/conditions';
import { matchesSettings, settingsActions, useSettingsDraft, type SettingsSource, type SettingsPreset } from '../src/advanced/ui/settings/settings-draft';
import { createComponentRenderer } from './render-component';

const schema = {
  properties: {
    limit: { type: 'integer', default: 4 },
    title: { type: 'string' },
    metadata: { type: 'object', default: { a: 1, b: 2 } },
    key: { type: 'string', format: 'password', default: 'hidden' },
    id: { type: 'string', readOnly: true },
  },
};
const localize = (value: unknown) => typeof value === 'string' ? value : '';

describe('schema settings drafts', () => {
  test('a schema update revokes stale edits without deleting stored or unrelated values', async () => {
    const source = reactive<SettingsSource>({
      schema: { properties: {
        name: { type: 'string' }, old: { type: 'boolean' }, limit: { type: 'number' },
        visibility: { type: 'string' }, note: { type: 'string' },
      } },
      modelValue: { name: 'Ada', limit: 1, visibility: 'public', other: 10 },
    });
    const draft = useSettingsDraft(source);
    draft.edit({ ...draft.values.value, name: 'Local', old: true, limit: 2, visibility: 'secret', note: 'valid' });
    source.modelValue = { name: 'External', limit: 'low', visibility: 'public', other: 20 };
    source.schema = { properties: {
      name: { type: 'string', readOnly: true }, limit: { type: 'string' },
      visibility: { type: 'string' }, note: { type: 'string' },
    } };
    source.uiHints = { fields: { visibility: { disabled: true } } };
    expect(draft.values.value).toEqual({ ...source.modelValue, note: 'valid' });
    await nextTick();
    source.uiHints = {};
    expect(draft.values.value).toEqual({ ...source.modelValue, note: 'valid' });
    source.schema.readOnly = true;
    expect(draft.values.value).toEqual(source.modelValue);
    expect(draft.dirty.value).toBe(false);
  });

  test('merges incoming changes, preserves local edits and drops acknowledged values', async () => {
    const source = reactive<SettingsSource>({ schema, modelValue: { title: 'Before' } });
    const draft = useSettingsDraft(source);
    expect(draft.values.value).toEqual({ title: 'Before', limit: 4, metadata: { a: 1, b: 2 } });
    draft.edit({ ...draft.values.value, metadata: { b: 2, a: 1 } });
    expect(draft.dirty.value).toBe(false);
    draft.edit({ ...draft.values.value, limit: 8 });
    expect(source.modelValue).toEqual({ title: 'Before' });
    source.modelValue = { title: 'After', limit: 2 };
    await nextTick();
    expect(draft.values.value).toMatchObject({ title: 'After', limit: 8 });
    expect(draft.dirty.value).toBe(true);
    source.modelValue.limit = 8;
    await nextTick();
    expect(draft.dirty.value).toBe(false);
    source.modelValue.limit = 10;
    expect(draft.values.value.limit).toBe(10);
  });

  test('discard clears invalid drafts even without a valid committed edit', () => {
    const draft = useSettingsDraft({ schema, modelValue: {} });
    draft.errors.value = { metadata: 'Requires an object' };
    expect(draft.dirty.value).toBe(true);
    expect(draft.invalid.value).toBe(true);
    draft.discard();
    expect(draft.invalid.value).toBe(false);
    expect(draft.dirty.value).toBe(false);
    expect(draft.revision.value).toBe(1);
  });

  test('presets respect bounded numbers, length limits and disabled selections', () => {
    const { presets } = settingsActions({
      modelValue: {},
      schema: {
        properties: {
          limit: { type: 'number', maximum: 5 },
          name: { type: 'string', maxLength: 3 },
          team: { type: 'string' },
          enabled: { type: 'boolean' },
        },
      },
      fieldOptions: { team: [{ value: 'dev', label: 'Development', disabled: true }] },
      presets: [{ id: 'batch', label: 'Batch', values: { limit: 6, name: 'long', team: 'dev', enabled: false } }],
    }, localize);
    expect(presets[0].values).toEqual({ enabled: false });
  });

  test('presets exclude secrets, read-only fields, unknown names and incompatible values', () => {
    const actions = settingsActions({ schema, modelValue: {}, uiHints: { presets: [
      null, { id: 'empty', values: { limit: '7' } }, { id: 'invalid', values: [] },
      { id: 'low', values: { limit: 1, id: 'readonly', key: 'secret', other: false } },
      { id: 'low', values: { limit: 2 } },
    ] } }, localize);
    expect(actions.presets).toEqual([{ id: 'low', label: 'low', hint: '', values: { limit: 1 } }]);
    expect(actions.defaults).toEqual({ limit: 4, metadata: { a: 1, b: 2 } });
    expect(matchesSettings({ limit: '1' }, { limit: 1 })).toBe(false);
    expect(matchesSettings({ data: { x: 1, y: [] } }, { data: { y: [], x: 1 } })).toBe(true);
  });
});

describe('condition operands', () => {
  test('rejects malformed imported operands and ignores unavailable operators', () => {
    const field: ConditionField = {
      value: 'price', label: 'Price', kind: 'number',
      operators: JSON.parse('["constructor", "eq", "eq", null, {"value":"unknown","label":"Unknown","input":"bad"}]'),
    };
    const choices = conditionOperators(field, localize);
    expect(choices.map(operator => operator.value)).toEqual(['eq']);
    for (const value of [null, 123, ['1', false]]) {
      const rule = JSON.parse(JSON.stringify({ field: 'price', operator: 'eq', value }));
      const op = Array.isArray(value) ? { ...choices[0], input: 'list' as const } : choices[0];
      expect(conditionIssue(rule, field, op)).toBe('invalidNumber');
    }
  });

  test('converts between text, list and unary operators without mutating the input', () => {
    const field: ConditionField = { value: 'title', label: 'Title', operators: ['contains', 'in', 'isEmpty'] };
    const [contains, list, empty] = conditionOperators(field, localize);
    const original = { field: 'title', operator: 'contains', value: 'draft' };
    const multiple = conditionRule(field, list, original);
    expect(multiple.value).toEqual(['draft']);
    expect(conditionRule(field, contains, multiple)).toEqual(original);
    expect(conditionRule(field, empty, multiple)).toEqual({ field: 'title', operator: 'isEmpty' });
    expect(conditionRule({ value: 'other', label: 'Other' }, contains, multiple).value).toBe('');
  });

  test('validates unavailable choices, custom operators, numeric input and missing lists', () => {
    const field: ConditionField = { value: 'price', label: 'Price', kind: 'number' };
    const op = { value: 'range', label: 'From list', input: 'list' } as const;
    const rule = conditionRule(field, op);
    expect(conditionIssue(rule, field, op)).toBe('missing');
    expect(conditionIssue({ ...rule, value: ['1', 'Infinity'] }, field, op)).toBe('invalidNumber');
    expect(conditionIssue({ ...rule, value: ['0', '-0.5'] }, field, op)).toBeUndefined();
    expect(conditionIssue(rule)).toBe('unavailable');
    const options = [{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }];
    const choice = { value: 'team', label: 'Team', options };
    const [equals] = conditionOperators(choice, localize);
    expect(conditionRule(choice, equals).value).toBe('b');
    expect(conditionIssue({ field: 'team', operator: 'eq', value: 'a' }, choice, equals)).toBe('invalidOption');
  });
});

describe('portable settings components', () => {
  const render = createComponentRenderer();
  test('shares validated presets and edit state with host actions', async () => {
    const html = await render('/src/advanced/ui/settings/SchemaSettingsEditor.vue', {
      schema, modelValue: {}, saving: true, presets: [{ id: 'normal', label: 'Normal', values: { limit: 4, key: 'secret' } }],
    }, {
      preset: ({ preset, active, disabled, apply }: { preset: SettingsPreset; active: boolean; disabled: boolean; apply: () => void }) =>
        [Object.keys(preset.values).join(), active, disabled, typeof apply].join('/'),
      actions: ({ dirty, invalid, disabled }: Record<string, boolean>) => [dirty, invalid, disabled].join('/'),
    });
    expect(html).toContain('limit/true/true/function');
    expect(html).toContain('false/false/true');
  });

  test('custom condition pickers leave ordinary operands and list inputs intact', async () => {
    const html = await render('/src/advanced/ui/settings/ConditionBuilder.vue', {
      fields: [{ value: 'user', label: 'User', customValue: true }, { value: 'text', label: 'Text' }],
      modelValue: [
        { field: 'user', operator: 'eq', value: 'Ada' },
        { field: 'user', operator: 'in', value: ['Grace'] },
        { field: 'text', operator: 'contains', value: 'Hello' },
      ],
      showAdd: false, showMatchMode: false, getRowKey: (_: unknown, index: number) => 'entry ' + index,
    }, {
      value: ({ rule, update }: { rule: { value: string }; update: unknown }) => 'Picker ' + rule.value + ' ' + typeof update,
      actions: ({ index }: { index: number }) => 'Action ' + index,
      detail: ({ index }: { index: number }) => 'Detail ' + index,
    });
    expect(html).toContain('Picker Ada function');
    expect(html).toContain('Grace');
    expect(html).toContain('value="Hello"');
    expect(html).toContain('Action 1');
    expect(html).toContain('Detail 2');
    expect(html).not.toMatch(/Add condition|All conditions|Duplicate condition|Picker Grace|Picker Hello/);
  });
  test('renders imported conditions with distinct accessible IDs even for shared rule objects', async () => {
    const rule = { field: 'price', operator: 'eq', value: null };
    const html = await render('/src/advanced/ui/settings/ConditionBuilder.vue', {
      fields: [{ value: 'price', label: 'Price', kind: 'number' }],
      modelValue: [rule, rule, null], disabled: true,
    });
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    expect(ids.length).toBeGreaterThan(6);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html.match(/Enter a valid number\./g)).toHaveLength(2);
    expect(html).toContain('Choose an available field and operator.');
    expect(html.match(/<(?:button|input)\b[^>]*>/g)?.every(tag => /\bdisabled\b/.test(tag))).toBe(true);
  });

  test('renders the active preset and prevents saving a clean form', async () => {
    const html = await render('/src/advanced/ui/settings/SchemaSettingsEditor.vue', {
      schema, modelValue: {}, presets: [{ id: 'normal', label: 'Normal', values: { limit: 4 } }],
    });
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('No pending changes');
    expect(html).toMatch(/<button[^>]*base-button--primary[^>]*disabled/);
    expect(html).not.toContain('value="hidden"');
  });

  test('renders labelled controls, match modes and localized errors', async () => {
    const html = await render('/src/advanced/ui/settings/ConditionBuilder.vue', {
      fields: [{ value: 'title', label: 'Title' }, { value: 'active', label: 'Active', kind: 'boolean' }],
      modelValue: [{ field: 'active', operator: 'isTrue' }, { field: 'title', operator: 'eq', value: '' }],
      matchMode: 'or',
    });
    expect(html).toContain('Any condition');
    expect(html).toContain('Duplicate condition 1');
    expect(html).toContain('Enter a value.');
    expect(html.match(/<input /g)).toHaveLength(1);
    expect(html).toContain('aria-invalid="true"');
  });
});
