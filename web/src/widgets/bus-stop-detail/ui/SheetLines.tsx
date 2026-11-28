import type { BusLine } from '@/entities/bus-stop';
import { ListItem, Tag } from '@/shared/ui';
import { type LineRow, NO_FREQUENCY, toLineRows } from '../lib/toLineRows';

function scheduleText({ schedule, frequency }: LineRow): string {
  return frequency === NO_FREQUENCY ? schedule : `${schedule} · cada ${frequency}`;
}

function LineItem({ row }: { row: LineRow }) {
  return (
    <ListItem
      density="sm"
      leading={
        <Tag label={row.label} variant={row.isNight ? 'inverse' : 'default'} ring={row.isNight} />
      }
      title={`Hacia ${row.towards}`}
      subtitle={scheduleText(row)}
      trailingCaption={row.isNight ? { text: 'Nocturno', tone: 'muted' } : undefined}
    />
  );
}

// The mobile sheet lists the lines, one row each: the desktop card has room for a table.
export function SheetLines({ lines }: { lines: readonly BusLine[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-section text-fg">Líneas de esta parada · horario de hoy</h3>
      <ul aria-label="Líneas de la parada" className="flex flex-col">
        {toLineRows(lines).map((row) => (
          <li key={`${row.label} ${row.towards}`}>
            <LineItem row={row} />
          </li>
        ))}
      </ul>
    </section>
  );
}
