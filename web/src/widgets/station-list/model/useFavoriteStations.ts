import { type Station, useAllStations } from '@/entities/station';
import { pickFavorites, useFavorites } from '@/features/toggle-favorite';
import { type DataStatus, useDataStatus } from '@/shared/lib';

const NO_STATIONS: readonly Station[] = [];

type FavoriteStations = { stations: readonly Station[]; status: DataStatus };

// Favorites come from the full list, not the nearby one: they show wherever they are, with the
// full list's status.
export function useFavoriteStations(): FavoriteStations {
  const { favorites } = useFavorites('bicimad');
  const query = useAllStations();
  const { status } = useDataStatus(query);
  const stations = query.data ? pickFavorites(query.data.stations, favorites) : NO_STATIONS;
  return { stations, status };
}
