import { nextTick, ref, watch, type CSSProperties, type Ref } from 'vue';
import { computeAnchoredPosition, type AnchorTarget, type Placement } from './anchored-position';

export interface AnchoredPositionOptions {
  placement?: Placement;
  offset?: number;
  matchAnchorWidth?: boolean;
}

export function useAnchoredPosition(
  anchor: Readonly<Ref<AnchorTarget | null>>,
  floating: Readonly<Ref<HTMLElement | null>>,
  open: Readonly<Ref<boolean>>,
  options: AnchoredPositionOptions = {},
): { style: Ref<CSSProperties>; placement: Ref<Placement>; update: () => void } {
  const style = ref<CSSProperties>({ position: 'fixed', top: '0px', left: '0px', opacity: 0 });
  const placement = ref<Placement>(options.placement ?? 'bottom-start');

  const update = (): void => {
    const anchorElement = anchor.value;
    const floatingElement = floating.value;
    if (!anchorElement || !floatingElement || typeof window === 'undefined') return;
    const anchorRect = anchorElement.getBoundingClientRect();
    const minWidth = options.matchAnchorWidth ? anchorRect.width : 0;
    const width = Math.max(floatingElement.offsetWidth, minWidth);
    const position = computeAnchoredPosition(
      anchorRect,
      { width, height: floatingElement.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      options.placement ?? 'bottom-start',
      options.offset ?? 0,
    );
    placement.value = position.placement;
    style.value = {
      position: 'fixed',
      top: `${position.top}px`,
      left: `${position.left}px`,
      ...(options.matchAnchorWidth ? { minWidth: `${minWidth}px` } : {}),
    };
  };

  const listen = (active: boolean): void => {
    const method = active ? 'addEventListener' : 'removeEventListener';
    window[method]('resize', update);
    window[method]('scroll', update, true);
  };

  watch(
    open,
    async (isOpen, _, onCleanup) => {
      if (typeof window === 'undefined') return;
      if (!isOpen) {
        style.value = { ...style.value, opacity: 0 };
        return;
      }
      let cancelled = false;
      onCleanup(() => {
        cancelled = true;
        listen(false);
      });
      await nextTick();
      if (cancelled) return;
      update();
      listen(true);
    },
    { immediate: true },
  );

  return { style, placement, update };
}

/** Keep keyboard focus and pointer events inside the nearest owning surface,
 * including a popover in the browser's top layer or its in-page fallback. */
export function anchoredPopupHost(source: Element | null | undefined): HTMLElement | 'body' {
  return source?.closest<HTMLElement>('.rm-popover__panel, dialog[open]') ?? 'body';
}
