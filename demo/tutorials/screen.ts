import type { guides } from './tours.json';

export type Guide = typeof guides[number];

export function studioDemo() {
  // TutorialFrame messages and ScreenLab measurements require the same origin.
  const shared = ['remakelive.stream', 'remakelive.github.io'].includes(location.hostname);
  const origin = shared || import.meta.env.DEV ? location.origin : 'https://remakelive.stream';
  return new URL('/remakelive-studio/demo/', origin);
}

export function demoUrl(guide: Guide, locale: string, instance: string) {
  const url = studioDemo();
  url.search = new URLSearchParams({
    scenario: guide.scenario, route: guide.route, locale, instance, framed: '1',
    theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
    preview: '1', tour: guide.id,
  }).toString();
  return url.href;
}
