import { useId } from 'react';
import type { ArrivalRef } from '@/entities/bus-stop';
import { formatDistance } from '@/entities/station';
import type { GeoPosition } from '@/shared/lib';
import { Button, Card, IconButton, Spinner, StaleNotice } from '@/shared/ui';
import { type StopDetail, useStopDetail } from '../model/useStopDetail';
import { Arrivals } from './Arrivals';
import { CardLines } from './CardLines';
import { StopLoadError } from './StopLoadError';

export type SelectedStopCardProps = {
  number: string;
  // The nearby list's center: the distance is read from it. Undefined hides the distance.
  center: GeoPosition | undefined;
  onClose: () => void;
  shownArrival?: ArrivalRef;
  onToggleOnMap?: (arrival: ArrivalRef) => void;
};

function metaOf(number: string, { distanceMeters }: StopDetail): string {
  const distance = distanceMeters === undefined ? [] : [formatDistance(distanceMeters)];
  return [`Parada ${number}`, ...distance].join(' · ');
}

// Compact, like the station card: a line of text rather than the mobile detail's EmptyState.
function NotFound({ number, onClose }: Pick<SelectedStopCardProps, 'number' | 'onClose'>) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="text-body text-fg-muted">
        {`No hay ninguna parada de la EMT con el número ${number}. Revisa el número que aparece en el poste.`}
      </p>
      <Button label="Volver a la lista" onClick={onClose} />
    </div>
  );
}

function Pending({ detail }: { detail: StopDetail }) {
  if (detail.isError) return <StopLoadError detail={detail} />;
  return (
    <output aria-busy="true" className="flex items-center gap-2 text-body text-fg-muted">
      <Spinner className="text-primary" />
      Cargando parada…
    </output>
  );
}

function CardContent({ detail, ...props }: SelectedStopCardProps & { detail: StopDetail }) {
  const { number, onClose, shownArrival, onToggleOnMap } = props;
  if (detail.isNotFound) return <NotFound number={number} onClose={onClose} />;
  if (!detail.stop) return <Pending detail={detail} />;
  return (
    <>
      {detail.stop.address ? (
        <p className="text-body text-fg-muted">{detail.stop.address}</p>
      ) : null}
      {detail.isStale ? (
        <StaleNotice layout="desktop" updatedAt={detail.updatedAt} onRetry={detail.retry} />
      ) : null}
      <Arrivals
        number={number}
        title="Próximas llegadas"
        headingLevel={3}
        showUpdated
        shownArrival={shownArrival}
        onToggleOnMap={onToggleOnMap}
      />
      <CardLines lines={detail.stop.lines} />
    </>
  );
}

// Floats over the top right of the map, beside the list. Only the body scrolls, so the title and
// «Cerrar» stay in view. Opening it leaves the focus where it was: the user keeps browsing the
// list or the map.
export function SelectedStopCard(props: SelectedStopCardProps) {
  const { number, center, onClose } = props;
  const detail = useStopDetail(number, center);
  const titleId = useId();

  return (
    <div className="absolute top-4 right-4 flex max-h-[calc(100%-196px)] w-95 max-w-[calc(100%-2rem)] flex-col">
      <Card titleId={titleId} fitHeight onEscape={onClose}>
        <Card.Header
          titleId={titleId}
          title={detail.stop?.name ?? `Parada ${number}`}
          meta={metaOf(number, detail)}
          cornerActions={
            <IconButton label="Cerrar la ficha de la parada" icon="close" onClick={onClose} />
          }
        />
        <Card.Body scrollable>
          <div className="flex flex-col gap-3.5">
            <CardContent detail={detail} {...props} />
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
