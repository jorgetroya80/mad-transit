import type { GeoPosition } from '@/shared/lib';
import { useStopDetail } from '../model/useStopDetail';

type StopStripLabelProps = { number: string; center: GeoPosition | undefined };

// The hidden sheet's strip. While loading or after an error there is no name yet: the number
// stands in, as in the header.
export function StopStripLabel({ number, center }: StopStripLabelProps) {
  const detail = useStopDetail(number, center);
  const name = detail.isNotFound
    ? 'Parada no encontrada'
    : (detail.stop?.name ?? `Parada ${number}`);
  return `Mostrar detalle · ${name}`;
}
