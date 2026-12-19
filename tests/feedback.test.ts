import { describe, expect, test } from 'bun:test';
import { deactivateSpotlight, dismissSpotlight, vSpotlight } from '../src/advanced/ui/feedback/v-spotlight';
import { createComponentRenderer } from './render-component';

describe('portable feedback controls', () => {
  const render = createComponentRenderer();
  const path = '/src/advanced/ui/feedback/';

  test('uses real navigation links only when the host supplies language URLs', async () => {
    const locales = ['es', 'fr', 'es'];
    const props = { locales, locale: 'fr' };
    const nav = await render(path + 'LanguageSwitcher.vue', {
      ...props, hrefFor: (code: string) => '/guides/' + code,
    });
    expect(nav).toContain('aria-label="Language"');
    expect(nav.match(/<a /g)).toHaveLength(2);
    expect(nav).toMatch(/<a [^>]*href="\/guides\/fr"[^>]*hreflang="fr"[^>]*aria-current="true">Français/);
    expect(nav).toContain('Español');
    const buttons = await render(path + 'LanguageSwitcher.vue', props);
    expect(buttons).not.toContain('<a ');
    expect(buttons).toContain('role="group"');
    expect(buttons).toContain('aria-pressed="true">Français');
    const select = await render(path + 'LanguageSwitcher.vue', { ...props, variant: 'select' });
    expect(select).toMatch(/<option [^>]*lang="fr" selected>Français/);
    expect(select.match(/ selected/g)).toHaveLength(1);
  });

  test('keeps the current locale visible when the host removes it from the available choices', async () => {
    const html = await render(path + 'LanguageSwitcher.vue', {
      variant: 'select', locale: 'es', locales: ['en', 'fr'],
    });
    expect(html).toMatch(/<option [^>]*value="es"[^>]* disabled selected>Español/);
    expect(html.match(/ selected/g)).toHaveLength(1);
    expect(html).toContain('Français');
  });

  test('accepts custom locale tags and names, falling back to the language tag', async () => {
    const nav = await render(path + 'LanguageSwitcher.vue', {
      locale: 'de', locales: ['de', 'pt-BR'], names: { de: 'Deutsch' },
    });
    expect(nav).toContain('aria-pressed="true">Deutsch');
    expect(nav).toContain('aria-pressed="false">pt-BR');
  });

  test('status actions describe the next step without requiring a mounted spotlight or tooltip', async () => {
    const html = await render(path + 'StatusAction.vue', {
      label: 'Disconnected', actionLabel: 'Reconnect', tone: 'error',
      detail: 'Click to retry', disabled: true, spotlight: true,
    });
    expect(html).toContain('aria-label="Disconnected. Reconnect"');
    expect(html).toContain('aria-description="Click to retry"');
    expect(html).toContain('base-status--error');
    expect(html).toMatch(/<button [^>]*disabled/);
    expect(html).not.toContain('rm-spotlight');
    expect(() => dismissSpotlight()).not.toThrow();
  });

  test('labels the recovery dialog and disables both host actions during retries', async () => {
    const component = path + 'SessionRecoveryDialog.vue';
    const html = await render(component, { open: true, state: 'expired', busy: true });
    expect(html).toContain('Session expired');
    expect(html).toContain('role="status">Reconnecting…');
    const [descriptionId, statusId] = html.match(/aria-describedby="([^"]+)"/)![1].split(' ');
    expect(html).toContain(`<p id="${descriptionId}"`);
    expect(html).toContain(`<p id="${statusId}"`);
    expect(html.match(/<button [^>]*disabled/g)).toHaveLength(2);
    expect(html).toMatch(/base-button--primary.*?Sign in again.*?base-button--default.*?Retry/s);
    const unavailable = await render(component, { open: true, retryLabel: 'Try again' });
    expect(unavailable).toContain('Connection interrupted');
    expect(unavailable).toMatch(/base-button--primary.*?Try again.*?base-button--default.*?Sign in again/s);
    expect(unavailable).toContain('role="status"></p>');
    expect(unavailable).not.toContain('disabled');
    expect(await render(component, { open: false })).not.toContain('aria-describedby');
  });

  test('clamps determinate progress and announces a localized completion', async () => {
    const component = path + 'ProgressToast.vue';
    for (const [progress, expected] of [[0, 0], [-2, 0], [0.556, 56], [0.999, 99], [1, 100], [20, 100]]) {
      const html = await render(component, { label: 'Deploy', progress });
      expect(html).toContain(`aria-valuenow="${expected}"`);
      expect(html).toContain(`aria-valuetext="${expected}%"`);
      expect(html).toContain('class="rm-progress-toast__percent" aria-hidden="true"');
      const labelId = html.match(/aria-labelledby="([^"]+)"/)?.[1];
      expect(html).toContain(`<strong id="${labelId}">Deploy`);
    }
    const loading = await render(component, { label: 'Deploy', stateLabel: 'Downloading' });
    expect(loading).toContain('Downloading');
    expect(loading).toContain('role="progressbar"');
    const completed = await render(component, { label: 'Deploy', state: 'success', dismissible: false });
    expect(completed).toContain('Completed');
    expect(completed).toContain('aria-valuenow="100"');
    expect(completed).not.toContain('<button');
  });

  test('indeterminate progress does not announce zero and a failed task stops animating', async () => {
    const component = path + 'ProgressToast.vue';
    for (const progress of [undefined, NaN, Infinity]) {
      const html = await render(component, { label: 'Deploy', progress });
      expect(html).toContain('role="progressbar"');
      expect(html).not.toContain('aria-valuenow');
      expect(html).toContain('aria-label="Close"');
    }
    const failed = await render(component, { label: 'Deploy', state: 'error', message: '<img />' });
    expect(failed).toContain('&lt;img /&gt;');
    expect(failed).toContain('Failed');
    expect(failed).not.toContain('role="progressbar"');
  });
});

test('spotlight keeps the active target, ignores its own writes and releases observers and pending frames', () => {
  const style = { visibility: 'visible', opacity: '1', getPropertyValue: () => '', setProperty() {} };
  const target = (left: number) => ({
    isConnected: true,
    getBoundingClientRect: () => ({ left, top: 0, width: 10, height: 10, right: left + 10, bottom: 10 }),
  }) as HTMLElement;
  const first = target(10);
  const second = target(20);
  let frame = false;
  let connected = false;
  let removed = false;
  const overlay = { style: { ...style, left: '' }, setAttribute() {}, remove() { removed = true; } };
  let notify!: (records: { target: unknown }[]) => void;
  const mocks = {
    document: Object.assign(new EventTarget(), {
      createElement: () => overlay, querySelector: () => null, body: { append() {} },
    }),
    window: Object.assign(new EventTarget(), {
      innerWidth: 100, innerHeight: 100,
      requestAnimationFrame() { frame = true; return 1; },
      cancelAnimationFrame() { frame = false; },
    }),
    getComputedStyle: () => style,
    MutationObserver: class {
      constructor(callback: typeof notify) { notify = callback; }
      observe() { connected = true; }
      disconnect() { connected = false; }
    },
  };
  const originals = Object.keys(mocks).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  try {
    Object.assign(globalThis, mocks);
    const mount = vSpotlight.mounted as (el: HTMLElement, binding: { value: boolean }) => void;
    mount(first, { value: true });
    mount(second, { value: true });
    deactivateSpotlight(first);
    expect(overlay.style.left).toBe('20px');
    expect(removed).toBe(false);
    notify([{ target: overlay }]);
    expect(frame).toBe(false);
    notify([{ target: second }]);
    expect(frame).toBe(true);
    dismissSpotlight();
    expect(frame).toBe(false);
    expect(connected).toBe(false);
    expect(removed).toBe(true);
    mocks.window.dispatchEvent(new Event('resize'));
    expect(frame).toBe(false);
  } finally {
    deactivateSpotlight(first);
    deactivateSpotlight(second);
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
