import { describe, expect, test } from 'bun:test';
import { isRendererSchema, type SchemaNode } from '../src/advanced/ui/renderer/schema';
import { createComponentRenderer } from './render-component';

describe('schema renderer', () => {
  const render = createComponentRenderer();
  const component = 'src/advanced/ui/renderer/SchemaRenderer.vue';

  test('recognizes only supported controls and explicit data bindings', () => {
    for (const node of [
      { type: 'script', text: 'unknown' }, { type: 'constructor' },
      { type: 'button', action: {}, label: 'Invalid' }, { type: 'form', schema: null },
      { type: 'input', bind: 'name' }, { type: 'range', label: 'Test', bind: 'n', step: 0 },
      { type: 'select', label: 'Team', bind: 'team', options: [null] },
      { type: 'card', children: [{ key: 'a', type: 'separator' }, { key: 'a', type: 'separator' }] },
    ]) expect(isRendererSchema(node)).toBe(false);
    expect(isRendererSchema({ type: 'stack', children: [{ type: 'separator' }] })).toBe(true);
  });

  test('bounds recursion, repeated subtrees and invalid structures before rendering', async () => {
    const cycle: Record<string, unknown> = { type: 'card' };
    cycle.children = [cycle];
    expect(isRendererSchema(cycle)).toBe(false);
    expect(isRendererSchema({ type: 'stack', children: Array(500).fill({ type: 'separator' }) })).toBe(false);
    const html = await render(component, { schema: { type: 'stack', children: [{ type: 'button', label: 'Bad' }] }, modelValue: {} });
    expect(html).toContain('role="alert"');
    expect(html).not.toContain('<button');
  });

  test('rejects malformed form properties, ambiguous choices and invalid comparison values', async () => {
    for (const schema of [
      { type: 'form', schema: { properties: [] } },
      { type: 'form', schema: { properties: { invalid: null } } },
      { type: 'select', bind: 'color', label: 'Color', options: [
        { label: 'Red', value: 'r' }, { label: 'Rose', value: 'r' },
      ] },
      { type: 'button', action: 'submit', label: 'Apply', disabledWhen: { bind: 'count', values: [Infinity] } },
    ]) {
      expect(isRendererSchema(schema)).toBe(false);
      const html = await render(component, { schema, modelValue: {} });
      expect(html).toContain('role="alert"');
    }
  });

  test('propagates a conditional lock to nested forms and handles a non-finite slider model', async () => {
    const html = await render(component, {
      schema: { type: 'stack', disabledWhen: { bind: 'running', values: [true] }, children: [
        { type: 'range', bind: 'count', label: 'Count', min: 5 },
        { type: 'form', schema: { properties: { name: { type: 'string' } } } },
        { type: 'button', action: 'submit', label: 'Apply' },
      ] },
      modelValue: { running: true, count: NaN },
    });
    expect(html).not.toContain('NaN');
    expect(html).toMatch(/<output[^>]*>5<\/output>/);
    expect(html.match(/<(?:button|input)\b[^>]*>/g)?.every(tag => /\bdisabled\b/.test(tag))).toBe(true);
  });

  test('forwards the host media picker through a nested form', async () => {
    const schema: SchemaNode = {
      type: 'card', children: [{
        type: 'form', schema: { properties: { audio: { type: 'string' } } },
        uiHints: { fields: { audio: { kind: 'media' } } },
      }],
    };
    expect(await render(component, { schema, modelValue: {} })).not.toContain('Browse…');
    expect(await render(component, { schema, modelValue: {}, openMediaPicker() {} })).toContain('Browse…');
  });

  test('renders scoped schema forms, literal keys, host choices and conditions without mutating the model', async () => {
    const schema: SchemaNode = {
      type: 'card', title: 'Profile', children: [
        { type: 'form', bind: 'profile', schema: { properties: { name: { type: 'string', title: 'Name' } } } },
        { type: 'input', bind: 'profile.name', label: 'Literal key' },
        { type: 'list', optionsFrom: 'teams' },
        { type: 'button', label: 'Save', action: 'save', disabledWhen: { bind: 'active', values: [false] } },
      ],
    };
    const modelValue = Object.freeze({ profile: { name: 'Ada' }, 'profile.name': 'Other', active: false });
    const html = await render(component, { modelValue, schema, options: { teams: [{ value: 'dev', label: 'Developers' }] } });
    for (const text of ['Profile', 'Ada', 'Other', 'Developers', 'Save']) expect(html).toContain(text);
    expect(html).toMatch(/<button[^>]+disabled/);
  });

  test('ignores arbitrary attributes and preserves escaping, inherited disablement and busy actions', async () => {
    const schema = { type: 'stack', children: [
      { type: 'text', text: '<b>safe</b>', innerHTML: 'bad-html' },
      { type: 'checkbox', label: 'Updates', bind: 'constructor' },
      { type: 'button', label: 'Send', action: 'submit', onClick: 'bad-handler' },
    ] };
    const html = await render(component, { schema, modelValue: {}, busyActions: ['submit'] });
    expect(html).toContain('&lt;b&gt;safe&lt;/b&gt;');
    expect(html).not.toContain('bad-html');
    expect(html).not.toContain('bad-handler');
    expect(html).not.toContain('checked');
    expect(html).toContain('aria-busy="true"');
    const locked = await render(component, { schema: { ...schema, disabled: true }, modelValue: {} });
    expect(locked).toMatch(/<input[^>]+disabled/);
  });
});
