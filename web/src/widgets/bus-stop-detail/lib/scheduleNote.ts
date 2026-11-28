import { NO_FREQUENCY, type LineRow } from './toLineRows';

const NIGHT_NOTE = 'Nocturno';

function frequencyNote(frequency: string): string | null {
  return frequency === NO_FREQUENCY ? null : `cada ${frequency}`;
}

export function scheduleNote({ frequency, isNight }: LineRow): string {
  const parts = [frequencyNote(frequency), isNight ? NIGHT_NOTE : null];
  return parts.filter((part) => part !== null).join(' · ');
}
