import type { MapLocation } from '@/shared/lib';
import { DataAttribution } from '@/shared/ui';
import { BusStopList } from '@/widgets/bus-stop-list';

type BusPanelProps = {
  location: MapLocation;
  layout: 'desktop' | 'mobile';
};

// The nearby stops, with the EMT credit at the foot. The open stop is shown elsewhere: in a card
// on desktop, in the sheet on mobile.
export function BusPanel({ location, layout }: BusPanelProps) {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <BusStopList
        center={location.center}
        isApproximateLocation={location.isApproximateLocation}
        isLocationDenied={location.isLocationDenied}
        layout={layout}
        onLocate={location.locate}
        isLocating={location.status === 'pending'}
      />
      <footer className="mt-auto">
        <DataAttribution />
      </footer>
    </div>
  );
}
