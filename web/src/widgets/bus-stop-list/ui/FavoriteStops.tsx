import type { BusStop } from '@/entities/bus-stop';
import { useFavoritesOpen } from '@/features/toggle-favorite';
import { Disclosure } from '@/shared/ui';
import { useFavoriteStops } from '../model/useFavoriteStops';
import { BusStopRows } from './BusStopRows';

type FavoriteStopsProps = {
  // The nearby stops, for the distance of the favorites among them.
  nearby: readonly BusStop[] | undefined;
  selectedNumber: string | undefined;
  onSelect: (number: string) => void;
};

export function FavoriteStops({ nearby, selectedNumber, onSelect }: FavoriteStopsProps) {
  const stops = useFavoriteStops(nearby);
  const [isOpen, setOpen] = useFavoritesOpen('bus');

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
