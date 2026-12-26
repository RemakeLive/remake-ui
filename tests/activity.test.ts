import { expect, test } from 'bun:test';
import { h } from 'vue';
import { createComponentRenderer } from './render-component';

const render = createComponentRenderer();

test('feed separates the bounded event list from reactions', async () => {
  const html = await render('/src/components/ActivityFeed.vue', { empty: true, emptyLabel: 'No activity', label: 'Events' }, {
    reactions: () => h('aside', 'One reaction'),
  });
  expect(html).toContain('role="list" aria-label="Events"');
  expect(html).toContain('No activity');
  expect(html).toMatch(/No activity[\s\S]*<\/div>[\s\S]*<aside>One reaction<\/aside>/);
});

test('event cards retain distinct accessible author and message actions', async () => {
  const html = await render('/src/components/EventCard.vue', {
    author: 'Ada', text: 'Hello', authorLabel: 'Profile Ada', messageLabel: 'Inspect Ada', messageDescription: 'Chat message',
    tone: 'chat', selected: true, time: '12:04', datetime: '2026-01-01T12:04:00.000Z',
  });
  expect(html).toContain('event-card--chat');
  expect(html).toContain('aria-current="true"');
  expect(html).toContain('aria-label="Profile Ada"');
  expect(html).toContain('aria-label="Inspect Ada"');
  expect(html).toContain('aria-description="Chat message"');
  expect(html.match(/<button\b/g)).toHaveLength(2);
  expect(html).toContain('datetime="2026-01-01T12:04:00.000Z"');
});

test('transcript cards keep the avatar and details independently operable', async () => {
  const html = await render('/src/components/EventCard.vue', {
    transcript: true, author: 'Ada', text: 'Hello', messageLabel: 'Hello', alwaysTime: true, time: '12:04',
  }, { avatar: () => h('i', 'A'), 'author-badges': () => h('span', 'MOD') });
  expect(html).toContain('rm-event-card--transcript');
  expect(html).toContain('aria-label="Ada"');
  expect(html).toContain('aria-label="Hello"');
  expect(html).toContain('MOD');
  expect(html).toContain('12:04');
  expect(html.match(/<button\b/g)).toHaveLength(2);
});

test('profile header can show a name, handle and level independently of avatar data', async () => {
  const html = await render('/src/components/ProfileHeader.vue', { name: 'Ada', handle: '@ada', level: 'Level 5' });
  expect(html).toContain('<strong>Ada</strong>');
  expect(html).toContain('@ada');
  expect(html).toContain('Level 5');
});

test('inspector panel renders tabs, the selected content and an accessible close button', async () => {
  const props = {
    title: 'Inspector', closeLabel: 'Close inspector', modelValue: 'event',
    tabs: [{ value: 'event', label: 'Event' }, { value: 'profile', label: 'Profile', disabled: true }],
  };
  const html = await render('/src/components/InspectorPanel.vue', props, {
    default: ({ value }: { value: string }) => h('p', 'Selected: ' + value),
  });
  expect(html).toContain('aria-label="Close inspector"');
  expect(html).toContain('role="tablist"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain('Selected: event');
  expect(html).toContain('disabled');
});

test('an author-only card omits the blank select action and still accepts slot messages', async () => {
  const path = '/src/components/EventCard.vue';
  const props = { author: 'Ada', text: '   ' };
  const empty = await render(path, props);
  expect(empty.match(/<button\b/g)).toHaveLength(1);
  expect(empty).not.toContain('event-card__content');
  const rich = await render(path, props, { message: () => h('strong', 'Welcome') });
  expect(rich.match(/<button\b/g)).toHaveLength(2);
  expect(rich).toContain('<strong>Welcome</strong>');
});

test('compact inspector has one tab bar and no redundant heading', async () => {
  const html = await render('/src/components/InspectorPanel.vue', { title: 'Inspector', compact: true, closeLabel: 'Close', modelValue: 'selection', tabs: [{value:'audience',label:'Audience'},{value:'selection',label:'Selection'}] });
  expect(html).toContain('rm-inspector-panel--compact');
  expect(html.match(/role="tab"/g)).toHaveLength(2);
  expect(html).not.toContain('<h2');
  expect(html).toContain('aria-label="Close"');
});

test('detail metrics preserve values and semantic labels', async () => {
  const html = await render('/src/components/DetailMetrics.vue',{items:[{id:'count',label:'Quantity',value:0},{id:'points',label:'Points',value:'+3'}]});
  expect(html).toContain('rm-detail-metrics');
  expect(html).toContain('Quantity</dt>');
  expect(html).toContain('<dd>0</dd>');
  expect(html).toContain('<dd>+3</dd>');
});
