import { createApp, h, nextTick, ref, type Component } from 'vue';
import { ConditionBuilder, SchemaForm, SchemaSettingsEditor, type ConditionRule } from '@remakelive/ui/advanced';

function mount(render: () => ReturnType<typeof h>) {
  const root = document.createElement('div');
  const app = createApp({ render });
  app.mount(root);
  return { root, unmount: () => app.unmount() };
}

type Rule = ConditionRule & { id: string };
type Callbacks = { update(value: string): void; duplicate(): void; remove(): void };
const fields = ['a', 'b'].map(value => ({ value, label: value, customValue: true }));
const stable = (rule: Rule) => rule.id;
const positional = (rule: Rule, index: number) => index + '-' + rule.field;

function conditions(getRowKey?: (rule: Rule, index: number) => string, sameField = false, recreate = false, definitions = fields) {
  const rules = ref<Rule[]>([
    { id: 'A', field: 'a', operator: 'eq', value: 'one' },
    { id: 'B', field: sameField ? 'a' : 'b', operator: 'eq', value: 'two' },
  ]);
  const callbacks: Callbacks[] = [];
  const writes: Rule[][] = [];
  const { unmount } = mount(() => h(ConditionBuilder as Component, {
    fields: definitions, getRowKey, showMatchMode: false, modelValue: rules.value,
    'onUpdate:modelValue': (next: Rule[]) => {
      writes.push(next);
      rules.value = recreate ? next.map(rule => ({ ...rule })) : next;
    },
  }, {
    value: ({ index, update }: { index: number } & Pick<Callbacks, 'update'>) => {
      callbacks[index] = { update } as Callbacks;
      return h('span');
    },
    actions: ({ index, duplicate, remove }: { index: number } & Omit<Callbacks, 'update'>) => {
      Object.assign(callbacks[index], { duplicate, remove });
      return h('span');
    },
  }));
  return { rules, writes, callbacks, unmount };
}

const schema = { properties: { track: { type: 'string' } } };
const uiHints = { fields: { track: { kind: 'media', mode: 'directory' } } };
const directory = { referenceVersion: 1, name: 'Media', path: '/media' };
const selection = { type: 'directory', directory } as const;

function media(keyed: boolean) {
  const model = ref({ id: 'A', track: '' });
  const replies: Array<(choice: typeof selection | null, error?: string) => void> = [];
  const writes: unknown[] = [];
  const { root, unmount } = mount(() => h(SchemaForm, {
    key: keyed ? model.value.id : undefined,
    schema, uiHints, modelValue: model.value,
    openMediaPicker: (_, reply) => { replies.push(reply); },
    'onUpdate:modelValue': next => writes.push(next),
  }));
  function pick() {
    root.querySelector<HTMLButtonElement>('.schema-control__media button')!.click();
    return replies.at(-1)!;
  }
  return { model, pick, writes, unmount };
}

export async function checkCallbacks() {
  const failures: string[] = [];
  function check(condition: boolean, name: string) {
    if (!condition) failures.push(name);
  }
  for (const key of [undefined, stable]) {
    const operator = ref<{ value: string; label: string; input?: 'single' | 'list' }>({ value: 'eq', label: '=' });
    const definitions = [{ ...fields[0], operators: [operator.value] }, fields[1]];
    const { rules, callbacks, writes, unmount } = conditions(key, false, false, definitions);
    const original = callbacks[0];
    operator.value.input = 'single';
    await nextTick();
    original.update('valid');
    await nextTick();
    check(rules.value[0].value === 'valid', 'implicit and explicit single are equivalent');
    const retained = { ...callbacks[0] };
    operator.value.input = 'list';
    rules.value[0].value = ['valid'];
    await nextTick();
    writes.length = 0;
    retained.update('late');
    retained.duplicate();
    retained.remove();
    check(!writes.length && Array.isArray(rules.value[0].value), 'changed operand kind with ' + (key?.name ?? 'default key'));
    unmount();
  }

  for (const [name, key, same, recreate] of [
    ['default', undefined, false, false],
    ['stable', stable, false, true],
    ['index-field alias', positional, true, false],
    ['index-field alias with recreated rows', positional, true, true],
  ] as const) {
    for (const action of ['update', 'duplicate', 'remove'] as const) {
      const { rules, callbacks, writes, unmount } = conditions(key, same, recreate);
      const a = callbacks[0];
      const b = rules.value[1];
      a.remove();
      await nextTick();
      a[action]('late');
      check(rules.value.length === 1 && rules.value[0].id === b.id && rules.value[0].value === 'two' && writes.length === 1,
        name + ' removed A ' + action);
      unmount();
    }
  }
  for (const action of ['update', 'duplicate', 'remove'] as const) {
    const { rules, callbacks, unmount } = conditions(stable);
    const b = callbacks[1];
    const [first, second] = rules.value;
    rules.value = [{ ...second, value: 'current' }, { ...first }];
    await nextTick();
    b[action]('new');
    const expected = { update: 'B-new,A-one', duplicate: 'B-current,B-current,A-one', remove: 'A-one' };
    check(rules.value.map(r => r.id + '-' + r.value).join() === expected[action], 'reordered B ' + action);
    unmount();
  }
  for (const change of [{ field: 'b' }, { operator: 'neq' }]) {
    const { rules, callbacks, writes, unmount } = conditions(stable);
    const a = callbacks[0];
    Object.assign(rules.value[0], change);
    await nextTick();
    a.update('late');
    a.duplicate();
    a.remove();
    check(writes.length === 0, 'in-place change ' + JSON.stringify(change));
    unmount();
  }

  {
    const { model, pick, writes, unmount } = media(true);
    const first = pick();
    const second = pick();
    model.value = { ...model.value };
    await nextTick();
    first(selection);
    check(!writes.length, 'superseded reply');
    second(selection);
    second(selection);
    check(JSON.stringify(writes) === JSON.stringify([{ id: 'A', track: directory }]), 'same record, one reply');
    const late = pick();
    unmount();
    await nextTick();
    late(selection);
    check(writes.length === 1, 'navigation unmount');
  }
  for (const keyed of [true, false]) {
    const { model, pick, writes, unmount } = media(keyed);
    const reply = pick();
    model.value = { id: 'B', track: '' };
    await nextTick();
    reply(selection);
    // A mounted form has no record identity unless the host supplies a Vue key.
    check(writes.length === (keyed ? 0 : 1), 'same-value record replacement, keyed=' + keyed);
    unmount();
  }

  for (const replacement of [[], [{ id: 'p', label: 'P', values: { track: 'new' } }]]) {
    const presets = ref([{ id: 'p', label: 'P', values: { track: 'old' } }]);
    const changes: unknown[] = [];
    let apply!: () => void;
    const { unmount } = mount(() => h(SchemaSettingsEditor, {
      schema, modelValue: {}, presets: presets.value, onChange: next => changes.push(next),
    }, { preset: (slot: { apply(): void }) => { apply = slot.apply; return h('span'); } }));
    const previous = apply;
    presets.value = replacement;
    await nextTick();
    previous();
    check(!changes.length, replacement.length ? 'replaced preset' : 'removed preset');
    if (replacement.length) {
      apply();
      check(JSON.stringify(changes.at(-1)) === '{"track":"new"}', 'current preset');
    }
    unmount();
  }
  return failures;
}
