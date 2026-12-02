import type { BusStop } from '@/entities/bus-stop';
import { BUS_FAVORITES_OPEN_STORAGE_KEY } from '@/shared/config';
import { useLocalStorage } from '@/shared/lib';
import { Disclosure } from '@/shared/ui';
import { useFavoriteStops } from '../model/useFavoriteStops';
import { BusStopRows } from './BusStopRows';

type FavoriteStopsProps = {
  // The nearby stops, for the distance of the favorites among them.
  nearby: readonly BusStop[] | undefined;
  selectedNumber: string | undefined;
  onSelect: (number: string) => void;
};

function parseOpen(raw: unknown): boolean | undefined {
  return typeof raw === 'boolean' ? raw : undefined;
}

export function FavoriteStops({ nearby, selectedNumber, onSelect }: FavoriteStopsProps) {
  const stops = useFavoriteStops(nearby);
  // Kept here, not in the disclosure, so the fold survives a reload.
  const [isOpen, setOpen] = useLocalStorage(BUS_FAVORITES_OPEN_STORAGE_KEY, parseOpen, true);

  if (stops.length === 0) return null;
  // The wrapper carries the section name the page uses to return the focus to a row.
  return (
    <div data-stop-list="favorites">
      <Disclosure
        open={isOpen}
        onOpenChange={setOpen}
        title="Favoritas"
        count={String(stops.length)}
        icon="star-filled"
        headingLevel={3}
      >
        <BusStopRows stops={stops} selectedNumber={selectedNumber} onSelect={onSelect} />
      </Disclosure>
    </div>
  );
}
