import { usePendingAction } from '@/shared/lib';
import { Banner } from '@/shared/ui';
import type { StopDetail } from '../model/useStopDetail';

// Busy while the retry asks; disabled until a Retry-After has passed.
export function StopLoadError({ detail }: { detail: StopDetail }) {
  const { isPending, run } = usePendingAction(detail.retry);
  return (
    <Banner
      tone="danger"
      icon="cloud-alert"
      title="No se pudo cargar la parada"
      message="El servicio de autobuses no está respondiendo. Suele ser temporal."
      action={{
        label: 'Reintentar',
        onClick: run,
        busy: isPending,
        disabled: detail.isRetryBlocked,
      }}
      announce="assertive"
    />
  );
}
