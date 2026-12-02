import { type RefObject, useCallback, useEffect, useRef } from 'react';

// DOM contract of widgets/bus-stop-list: each section carries `data-stop-list` with its name and
// a focusable heading; each row, `data-stop-number` on its <li>, around the row's button.
const ROW_SELECTOR = '[data-stop-number]';
const SECTION_SELECTOR = '[data-stop-list]';
const HEADING_SELECTOR = `${SECTION_SELECTOR} h3`;

// A stop can be listed in two sections (favorite and nearby), so the number alone is not enough.
type RowOrigin = { section: string; number: string };

function rowOriginOf(target: EventTarget | null): RowOrigin | undefined {
  if (!(target instanceof Element)) return undefined;
  const row = target.closest<HTMLElement>(ROW_SELECTOR);
  const section = row?.closest<HTMLElement>(SECTION_SELECTOR)?.dataset.stopList;
  const number = row?.dataset.stopNumber;
  if (number === undefined || section === undefined) return undefined;
  return { section, number };
}

// Section names are the list's own constants; the number is compared, not put in the selector.
function rowButton(panel: HTMLElement, { section, number }: RowOrigin): HTMLElement | undefined {
  const rows = panel.querySelectorAll<HTMLElement>(`[data-stop-list="${section}"] ${ROW_SELECTOR}`);
  const row = Array.from(rows).find((item) => item.dataset.stopNumber === number);
  return row?.querySelector<HTMLElement>('button') ?? undefined;
}

// Inert in the hidden sheet, the list cannot hold the focus: no target then.
function listFocusTarget(panel: HTMLElement, origin: RowOrigin | undefined, closedStop: string) {
  if (panel.closest('[inert]')) return undefined;
  const row = origin?.number === closedStop ? rowButton(panel, origin) : undefined;
  return row ?? panel.querySelector<HTMLElement>(HEADING_SELECTOR) ?? undefined;
}

// Where the focus goes in the mobile sheet, which swaps the list and the open stop in place.
type SheetFocusTargets = {
  // The row a stop opens from unmounts with the list.
  detailHeading: RefObject<HTMLElement | null>;
  // Takes the focus back when the list cannot, as when it comes back in the hidden sheet.
  listFallback: RefObject<HTMLElement | null>;
};

// On close the focus goes back to the row the stop was opened from, in its section, or to the
// first list heading when it came from the map, the search or a link. On desktop the list stays
// beside the stop card, so opening a stop never moves the focus. In the sheet (`sheet`) the row
// unmounts: a stop opened from it moves the focus to the stop name.
export function useStopListFocusReturn(openStop: string | undefined, sheet?: SheetFocusTargets) {
  const panelRef = useRef<HTMLElement | null>(null);
  const originRef = useRef<RowOrigin | undefined>(undefined);
  const lastOpenRef = useRef(openStop);
  const { detailHeading, listFallback } = sheet ?? {};

  // Listens to the rows' clicks bubbling up (Enter and Space on a button click it too).
  const attachPanel = useCallback((panel: HTMLElement | null) => {
    if (!panel) return undefined;
    const recordOrigin = (event: Event) => {
      const origin = rowOriginOf(event.target);
      if (origin) originRef.current = origin;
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
      if (openStop === originRef.current?.number) detailHeading?.current?.focus();
    } else if (previousStop !== undefined && openStop === undefined) {
      returnFocusToList(previousStop);
    }
  }, [openStop, detailHeading, listFallback]);

  return attachPanel;
}
