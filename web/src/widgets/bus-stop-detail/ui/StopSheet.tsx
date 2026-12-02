import type { Ref } from 'react';
import { useId } from 'react';
import type { ArrivalRef } from '@/entities/bus-stop';
import { useSelectedStop } from '@/features/select-stop';
import { FavoriteButton } from '@/features/toggle-favorite';
import { type GeoPosition, useCloseOnEscape } from '@/shared/lib';
import { Card, DataAttribution, EmptyState, IconButton, StaleNotice } from '@/shared/ui';
import { stopMeta } from '../lib/stopMeta';
import { useStopDetail } from '../model/useStopDetail';
import { Arrivals } from './Arrivals';
import { SheetLines } from './SheetLines';
import { StopPending } from './StopPending';

// The open stop inside the mobile sheet, in two pieces, as the station: the header goes in the
// sheet's fixed slot and the rest in its body, which scrolls. Both read the same cached detail,
// and both go back to the list on Escape.

type StopSheetProps = {
  number: string;
  // The nearby list's center: the distance is read from it. Undefined hides the distance.
  center: GeoPosition | undefined;
};

type StopSheetHeaderProps = StopSheetProps & { headingRef?: Ref<HTMLHeadingElement> };

export function StopSheetHeader({ number, center, headingRef }: StopSheetHeaderProps) {
  const detail = useStopDetail(number, center);
  const { clear } = useSelectedStop();
  const titleId = useId();

  return (
    <div className="pb-3">
      <Card as="div" elevation="flat" titleId={titleId} onEscape={clear}>
        <Card.Header
          titleId={titleId}
          title={detail.stop?.name ?? `Parada ${number}`}
          meta={stopMeta(number, detail)}
          titleRef={headingRef}
          titleAction={detail.stop ? <FavoriteButton service="bus" number={number} /> : null}
          leadingAction={
            <IconButton
              label="Volver a la lista"
              icon="chevron-left"
              iconSize={22}
              iconTone="primary"
              onClick={clear}
            />
          }
        />
      </Card>
    </div>
  );
}

type StopSheetBodyProps = StopSheetProps & {
  shownArrival?: ArrivalRef;
  onToggleOnMap?: (arrival: ArrivalRef) => void;
};

function NotFound({ number, onBack }: { number: string; onBack: () => void }) {
  return (
    <EmptyState
      tone="neutral"
      icon="pin"
      title="Parada no encontrada"
      message={`No hay ninguna parada de la EMT con el número ${number}. Revisa el número que aparece en el poste.`}
      action={{ label: 'Volver a la lista', onClick: onBack }}
      size="sm"
    />
  );
}

function BodyContent({ number, center, shownArrival, onToggleOnMap }: StopSheetBodyProps) {
  const detail = useStopDetail(number, center);
  const { clear } = useSelectedStop();

  if (detail.isNotFound) return <NotFound number={number} onBack={clear} />;
  if (!detail.stop) return <StopPending detail={detail} />;
  return (
    <>
      {detail.stop.address ? (
        <p className="text-body text-fg-muted">{detail.stop.address}</p>
      ) : null}
      {detail.isStale ? (
        <StaleNotice layout="mobile" updatedAt={detail.updatedAt} onRetry={detail.retry} />
      ) : null}
      <Arrivals
        number={number}
        title="Próximas llegadas"
        headingLevel={3}
        showUpdated
        shownArrival={shownArrival}
        onToggleOnMap={onToggleOnMap}
      />
      <SheetLines lines={detail.stop.lines} />
    </>
  );
}

// The list and its EMT credit unmount while the stop is open, so the stop credits EMT itself.
export function StopSheetBody(props: StopSheetBodyProps) {
  const { clear } = useSelectedStop();
  const escapeRef = useCloseOnEscape(clear);

  return (
    <div ref={escapeRef} className="flex min-h-full flex-col gap-4">
      <BodyContent {...props} />
      <footer className="mt-auto">
        <DataAttribution />
      </footer>
    </div>
  );
}
