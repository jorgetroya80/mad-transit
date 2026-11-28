import { formatDistance } from '@/entities/station';
import type { StopDetail } from '../model/useStopDetail';

// «Parada 72 · 12 m»: the distance only while the stop is among the nearby ones.
export function stopMeta(number: string, { distanceMeters }: StopDetail): string {
  const distance = distanceMeters === undefined ? [] : [formatDistance(distanceMeters)];
  return [`Parada ${number}`, ...distance].join(' · ');
}
