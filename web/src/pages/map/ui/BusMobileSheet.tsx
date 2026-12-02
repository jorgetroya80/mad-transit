import type { Ref } from 'react';
import type { ArrivalRef } from '@/entities/bus-stop';
import type { MapLocation } from '@/shared/lib';
import { BottomSheet } from '@/shared/ui';
import { StopSheetBody, StopSheetHeader, StopStripLabel } from '@/widgets/bus-stop-detail';
import type { useSheetSnap } from '../model/useSheetSnap';
import { BusPanel } from './BusPanel';

type BusMobileSheetProps = {
  sheet: ReturnType<typeof useSheetSnap>;
  // Where the page puts the focus that would be lost: see useStopListFocusReturn.
  panelRef: Ref<HTMLDivElement>;
  handleRef: Ref<HTMLButtonElement>;
  detailHeadingRef: Ref<HTMLHeadingElement>;
  location: MapLocation;
  // The stop in ?stop, if any: it takes the list's place.
  selectedStop: string | undefined;
  shownArrival?: ArrivalRef;
  onToggleOnMap?: (arrival: ArrivalRef) => void;
};

// The nearby stops, or the open stop in their place with its header in the sheet's fixed slot.
export function BusMobileSheet({
  sheet,
  panelRef,
  handleRef,
  detailHeadingRef,
  location,
  selectedStop,
  shownArrival,
  onToggleOnMap,
}: BusMobileSheetProps) {
  return (
    <BottomSheet
      label={selectedStop === undefined ? 'Paradas' : 'Detalle de la parada'}
      snap={sheet.snap}
      onSnapChange={sheet.setSnap}
      hideLabel={sheet.hideLabel}
      handleRef={handleRef}
      collapsedLabel={
        selectedStop === undefined ? (
          'Mostrar paradas cercanas'
        ) : (
          <StopStripLabel number={selectedStop} center={location.center} />
        )
      }
      header={
        selectedStop === undefined ? undefined : (
          <StopSheetHeader
            number={selectedStop}
            center={location.center}
            headingRef={detailHeadingRef}
          />
        )
      }
    >
      {selectedStop === undefined ? (
        <div ref={panelRef} className="flex min-h-full flex-col">
          <BusPanel location={location} layout="mobile" />
        </div>
      ) : (
        <StopSheetBody
          number={selectedStop}
          center={location.center}
          shownArrival={shownArrival}
          onToggleOnMap={onToggleOnMap}
        />
      )}
    </BottomSheet>
  );
}
