import type { MapLocation } from '@/shared/lib';
import { BusStopList } from '@/widgets/bus-stop-list';

type BusPanelProps = {
  location: MapLocation;
  layout: 'desktop' | 'mobile';
};

// The nearby stops. The open stop is shown elsewhere: in a card on desktop, in the sheet on mobile.
export function BusPanel({ location, layout }: BusPanelProps) {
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
