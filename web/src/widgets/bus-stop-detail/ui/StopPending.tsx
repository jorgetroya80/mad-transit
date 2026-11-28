import { Spinner } from '@/shared/ui';
import type { StopDetail } from '../model/useStopDetail';
import { StopLoadError } from './StopLoadError';

// The stop has not loaded yet: still asking, or failed.
export function StopPending({ detail }: { detail: StopDetail }) {
  if (detail.isError) return <StopLoadError detail={detail} />;
  return (
    <output aria-busy="true" className="flex items-center gap-2 text-body text-fg-muted">
      <Spinner className="text-primary" />
      Cargando parada…
    </output>
  );
}
