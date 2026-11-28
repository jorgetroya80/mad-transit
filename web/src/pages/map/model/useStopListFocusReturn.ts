import { type RefObject, useCallback, useEffect, useRef } from 'react';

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

// Inert in the hidden sheet, the list cannot hold the focus: no target then.
function listFocusTarget(panel: HTMLElement, origin: string | undefined, closedStop: string) {
  if (panel.closest('[inert]')) return undefined;
  const row = origin === closedStop ? rowButton(panel, closedStop) : undefined;
  return row ?? panel.querySelector<HTMLElement>(HEADING_SELECTOR) ?? undefined;
}

// Where the focus goes in the mobile sheet, which swaps the list and the open stop in place.
type SheetFocusTargets = {
  // The row a stop opens from unmounts with the list.
  detailHeading: RefObject<HTMLElement | null>;
  // Takes the focus back when the list cannot, as when it comes back in the hidden sheet.
  listFallback: RefObject<HTMLElement | null>;
};

// On close the focus goes back to the row the stop was opened from, or to the list heading when
// it came from the map, the search or a link. On desktop the list stays beside the stop card, so
// opening a stop never moves the focus. In the sheet (`sheet`) the row unmounts: a stop opened
// from it moves the focus to the stop name.
export function useStopListFocusReturn(openStop: string | undefined, sheet?: SheetFocusTargets) {
  const panelRef = useRef<HTMLElement | null>(null);
  const originRef = useRef<string | undefined>(undefined);
  const lastOpenRef = useRef(openStop);
  const { detailHeading, listFallback } = sheet ?? {};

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
    const previousStop = lastOpenRef.current;
    lastOpenRef.current = openStop;

    function returnFocusToList(closedStop: string) {
      const origin = originRef.current;
      originRef.current = undefined;
      const panel = panelRef.current;
      if (!panel) return;
      (listFocusTarget(panel, origin, closedStop) ?? listFallback?.current)?.focus();
    }

    if (previousStop === undefined && openStop !== undefined) {
      if (openStop === originRef.current) detailHeading?.current?.focus();
    } else if (previousStop !== undefined && openStop === undefined) {
      returnFocusToList(previousStop);
    }
  }, [openStop, detailHeading, listFallback]);

  return attachPanel;
}
