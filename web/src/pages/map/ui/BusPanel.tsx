import type { ArrivalRef } from '@/entities/bus-stop';
import type { MapLocation } from '@/shared/lib';
import { BusStopDetail } from '@/widgets/bus-stop-detail';
import { BusStopList } from '@/widgets/bus-stop-list';

type BusPanelProps = {
  location: MapLocation;
} & (
  | // On desktop the open stop floats in a card over the map, so the panel always lists.
    { layout: 'desktop' }
  | {
      layout: 'mobile';
      // The stop in ?stop, if any: its detail replaces the list.
      number: string | undefined;
      shownArrival?: ArrivalRef;
      onToggleOnMap?: (arrival: ArrivalRef) => void;
    }
);

export function BusPanel(props: BusPanelProps) {
  const { location, layout } = props;
  if (props.layout === 'mobile' && props.number !== undefined) {
    return (
      <BusStopDetail
        number={props.number}
        center={location.center}
        shownArrival={props.shownArrival}
        onToggleOnMap={props.onToggleOnMap}
      />
    );
  }
  return (
    <BusStopList
      center={location.center}
      isApproximateLocation={location.isApproximateLocation}
      isLocationDenied={location.isLocationDenied}
      layout={layout}
      onLocate={location.locate}
      isLocating={location.status === 'pending'}
    />
  );
}
