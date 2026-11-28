import { useCallback, useEffect, useRef } from 'react';

// DOM contract of widgets/bus-stop-list: its section carries `data-stop-list` and a focusable
// heading; each row, `data-stop-number` on its <li>, around the row's button.
const ROW_SELECTOR = '[data-stop-number]';
const HEADING_SELECTOR = '[data-stop-list] h3';

function stopNumberOf(target: EventTarget | null): string | undefined {
  if (!(target instanceof Element)) return undefined;
  return target.closest<HTMLElement>(ROW_SELECTOR)?.dataset.stopNumber;
}

function rowButton(panel: HTMLElement, number: string): HTMLElement | undefined {
  const rows = panel.querySelectorAll<HTMLElement>(ROW_SELECTOR);
  const row = Array.from(rows).find((item) => item.dataset.stopNumber === number);
  return row?.querySelector<HTMLElement>('button') ?? undefined;
}

// On desktop the list stays beside the stop card, so opening a stop never moves the focus. The
// card's close button unmounts with it: on close the focus goes back to the row the stop was
// opened from, or to the list heading when it came from the map, the search or a link.
export function useStopListFocusReturn(openStop: string | undefined) {
  const panelRef = useRef<HTMLElement | null>(null);
  const originRef = useRef<string | undefined>(undefined);
  const lastOpenRef = useRef(openStop);

  // Listens to the rows' clicks bubbling up (Enter and Space on a button click it too).
  const attachPanel = useCallback((panel: HTMLElement | null) => {
    if (!panel) return undefined;
    const recordOrigin = (event: Event) => {
      const number = stopNumberOf(event.target);
      if (number !== undefined) originRef.current = number;
    };
    panelRef.current = panel;
    panel.addEventListener('click', recordOrigin);
    return () => {
      panel.removeEventListener('click', recordOrigin);
      panelRef.current = null;
    };
  }, []);

  useEffect(() => {
    const closedStop = lastOpenRef.current;
    lastOpenRef.current = openStop;
    const panel = panelRef.current;
    if (closedStop === undefined || openStop !== undefined || !panel) return;

    const origin = originRef.current;
    originRef.current = undefined;
    const row = origin === closedStop ? rowButton(panel, closedStop) : undefined;
    (row ?? panel.querySelector<HTMLElement>(HEADING_SELECTOR))?.focus();
  }, [openStop]);

  return attachPanel;
}
