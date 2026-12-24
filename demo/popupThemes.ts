import { watch, type Ref } from 'vue';
import { appearanceTokens, type Appearance } from './appearance';

export function attachPopupThemes(appearance: Ref<Appearance>) {
  type PopupInfo = { owner: HTMLElement; keys: string[]; originals: Map<string, [string, string]>; hadTheme: boolean; originalTheme: string | null };
  const popups = new Map<HTMLElement, PopupInfo>();
  let pane: HTMLElement | null = null;
  const selector = '.popup-list, .menu-list, .base-floating-panel, .base-tooltip, .rm-spotlight';
  function remember(event: Event) {
    const target = event.target;
    if (!(target instanceof Element) || target.closest('[data-design-devtools]')) { pane = null; return; }
    const next = target.closest<HTMLElement>('.playground__pane');
    if (next) pane = next;
    else if (!target.closest(selector)) pane = null;
  }
  function restore(element: HTMLElement, info: PopupInfo, key: string) {
    const original = info.originals.get(key);
    if (original?.[0]) element.style.setProperty(key, original[0], original[1]);
    else element.style.removeProperty(key);
  }
  function update(element: HTMLElement, info: PopupInfo) {
    for (const key of info.keys) restore(element, info, key);
    const theme = info.owner.dataset.theme === 'light' ? 'light' : 'dark';
    element.dataset.theme = theme;
    const tokens = appearanceTokens(appearance.value, theme);
    info.keys = Object.keys(tokens);
    for (const [key, value] of Object.entries(tokens)) {
      if (!info.originals.has(key)) info.originals.set(key, [element.style.getPropertyValue(key), element.style.getPropertyPriority(key)]);
      element.style.setProperty(key, value);
    }
  }
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (!(node instanceof HTMLElement) || node.parentElement !== document.body || !node.matches(selector) || node.matches('[data-design-devtools]')) continue;
      const trigger = node.id ? document.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(node.id)}"]`) : null;
      const owner = trigger?.closest<HTMLElement>('.playground__pane') ?? pane;
      if (!owner) continue;
      const info: PopupInfo = { owner, keys: [], originals: new Map(), hadTheme: node.classList.contains('rm-theme'), originalTheme: node.getAttribute('data-theme') };
      node.classList.add('rm-theme'); update(node, info); popups.set(node, info);
    }
    for (const element of popups.keys()) if (!element.isConnected) popups.delete(element);
  });
  for (const event of ['pointerdown', 'focusin', 'keydown']) document.addEventListener(event, remember, true);
  observer.observe(document.body, { childList: true });
  const stop = watch(appearance, () => { for (const [element, info] of popups) update(element, info); }, { deep: true, flush: 'post' });
  return () => {
    observer.disconnect(); stop();
    for (const event of ['pointerdown', 'focusin', 'keydown']) document.removeEventListener(event, remember, true);
    for (const [element, info] of popups) {
      for (const key of info.keys) restore(element, info, key);
      if (!info.hadTheme) element.classList.remove('rm-theme');
      if (info.originalTheme === null) element.removeAttribute('data-theme'); else element.dataset.theme = info.originalTheme;
    }
  };
}
