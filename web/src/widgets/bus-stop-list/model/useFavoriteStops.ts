import { type BusStop, useAllStops } from '@/entities/bus-stop';
import { pickFavorites, useFavorites } from '@/features/toggle-favorite';

const NO_STOPS: readonly BusStop[] = [];

// The full list has no distances: a favorite among the nearby stops takes its distance from them.
function withNearbyDistance(stops: readonly BusStop[], nearby: readonly BusStop[] | undefined) {
  const distances = new Map(nearby?.map((stop) => [stop.number, stop.distanceMeters]));
  return stops.map((stop) => ({ ...stop, distanceMeters: distances.get(stop.number) }));
}

// From the full list, not the nearby one: favorites show wherever they are. Without its data
// (loading, failed, offline) there are none to show.
export function useFavoriteStops(nearby: readonly BusStop[] | undefined): readonly BusStop[] {
  const { favorites } = useFavorites('bus');
  const { data } = useAllStops();
  if (!data) return NO_STOPS;
  return withNearbyDistance(pickFavorites(data.stops, favorites), nearby);
}
