import { expect, test } from 'bun:test';
import { createComponentRenderer } from './render-component';

const render = createComponentRenderer();
const component = '/src/tutorials/TutorialScene.vue';
const rows = [
  { kind: 'field', label: 'Creator', value: '<sample>' },
  { kind: 'button', value: 'Connect', active: true },
];

test('renders practice fields as text and exposes only the next step button', async () => {
  const html = await render(component, { rows, advanceLabel: 'Next' });
  expect(html).toContain('&lt;sample&gt;');
  expect(html).not.toContain('<input');
  expect(html.match(/<button /g)).toHaveLength(1);
  expect(html).toContain('type="button"');
  expect(html).toContain('aria-label="Connect · Next"');
});

test('a read-only preview has no focus targets', async () => {
  const html = await render(component, { rows });
  expect(html).not.toContain('<button');
  expect(html).toContain('Connect');
});
