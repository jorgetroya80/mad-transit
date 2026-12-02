import type { Need } from '@/entities/station';
import { useFavoritesOpen } from '@/features/toggle-favorite';
import { Disclosure } from '@/shared/ui';
import { needCaption } from '../lib/needCaption';
import { useFavoriteStations } from '../model/useFavoriteStations';
import { StationRows } from './StationRows';
import { StationSection } from './StationSection';

type FavoriteStationsProps = {
  need: Need;
  selectedNumber: string | undefined;
  onSelect: (number: string) => void;
  // On desktop and mobile the section folds, and the mode already says what the numbers count.
  isCollapsible: boolean;
  level?: 2 | 3;
};

export function FavoriteStations({
  need,
  selectedNumber,
  onSelect,
  isCollapsible,
  level = 2,
}: FavoriteStationsProps) {
  const { stations, status } = useFavoriteStations();
  const [isOpen, setOpen] = useFavoritesOpen('bicimad');

  if (stations.length === 0) return null;
  const rows = (
    <StationRows
      stations={stations}
      need={need}
      status={status}
      selectedNumber={selectedNumber}
      onSelect={onSelect}
    />
  );
  if (!isCollapsible) {
    return (
      <StationSection section="favorites" heading="Favoritas" caption={needCaption(need)}>
        {rows}
      </StationSection>
    );
  }
  // The wrapper carries the section tag the page uses to return the focus to a row.
  return (
    <div data-station-list="favorites">
      <Disclosure
        open={isOpen}
        onOpenChange={setOpen}
        title="Favoritas"
        count={String(stations.length)}
        icon="star-filled"
        headingLevel={level}
      >
        {rows}
      </Disclosure>
    </div>
  );
}
