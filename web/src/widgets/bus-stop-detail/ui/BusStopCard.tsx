import { useSelectedStop } from '@/features/select-stop';
import { type SelectedStopCardProps, SelectedStopCard } from './SelectedStopCard';

type BusStopCardProps = Omit<SelectedStopCardProps, 'number' | 'onClose'>;

// The card of ?stop, remounted for each stop so nothing carries over from the previous one.
export function BusStopCard(props: BusStopCardProps) {
  const { number, clear } = useSelectedStop();

  if (number === undefined) return null;
  return <SelectedStopCard key={number} number={number} onClose={clear} {...props} />;
}
