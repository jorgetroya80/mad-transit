import type { ArrivalRef } from '@/entities/bus-stop';
import { formatDistance } from '@/entities/station';
import { useSelectedStop } from '@/features/select-stop';
import type { GeoPosition } from '@/shared/lib';
import { EmptyState, IconButton, Spinner, StaleNotice } from '@/shared/ui';
import { type StopDetail, useStopDetail } from '../model/useStopDetail';
import { Arrivals } from './Arrivals';
import { SheetLines } from './SheetLines';
import { StopLoadError } from './StopLoadError';

type BusStopDetailProps = {
  number: string;
  // The nearby list's center: the distance is read from it. Undefined hides the distance.
  center: GeoPosition | undefined;
  shownArrival?: ArrivalRef;
  onToggleOnMap?: (arrival: ArrivalRef) => void;
};

const MESSAGE_CLASSES = 'flex items-center gap-2 text-body text-fg-muted';
const HEAD_CLASSES = 'text-meta font-normal text-fg-muted';

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <EmptyState
      tone="neutral"
      icon="bus"
      title="Parada no encontrada"
      message="Puede que el enlace sea antiguo o que la parada ya no exista."
      action={{ label: 'Volver a la lista', onClick: onBack }}
      size="sm"
    />
  );
}

function StopHeader({
  number,
  detail,
  onBack,
}: {
  number: string;
  detail: StopDetail;
  onBack: () => void;
}) {
  const { stop, distanceMeters } = detail;
  const distance = distanceMeters === undefined ? '' : ` · ${formatDistance(distanceMeters)}`;
  return (
    <header className="flex items-start gap-2">
      <IconButton
        label="Volver a la lista"
        icon="chevron-left"
        iconSize={22}
        iconTone="primary"
        onClick={onBack}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={HEAD_CLASSES}>{`Parada ${number}${distance}`}</p>
        <h3 className="text-section break-words text-fg">{stop?.name ?? `Parada ${number}`}</h3>
        {stop?.address ? <p className="text-body text-fg-muted">{stop.address}</p> : null}
      </div>
    </header>
  );
}

function Pending({ detail }: { detail: StopDetail }) {
  if (detail.isError) return <StopLoadError detail={detail} />;
  return (
    <output aria-busy="true" className={MESSAGE_CLASSES}>
      <Spinner className="text-primary" />
      Cargando parada…
    </output>
  );
}

export function BusStopDetail({ number, center, shownArrival, onToggleOnMap }: BusStopDetailProps) {
  const detail = useStopDetail(number, center);
  const { clear } = useSelectedStop();

  if (detail.isNotFound) return <NotFound onBack={clear} />;
  return (
    <div className="flex flex-col gap-4">
      <StopHeader number={number} detail={detail} onBack={clear} />
      {detail.isStale ? (
        <StaleNotice layout="mobile" updatedAt={detail.updatedAt} onRetry={detail.retry} />
      ) : null}
      {detail.stop ? (
        <>
          <Arrivals number={number} shownArrival={shownArrival} onToggleOnMap={onToggleOnMap} />
          <SheetLines lines={detail.stop.lines} />
        </>
      ) : (
        <Pending detail={detail} />
      )}
    </div>
  );
}
