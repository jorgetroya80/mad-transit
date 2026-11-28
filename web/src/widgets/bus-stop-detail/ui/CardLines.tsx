import type { BusLine } from '@/entities/bus-stop';
import { Table, type TableColumn, type TableRow } from '@/shared/ui';
import { scheduleNote } from '../lib/scheduleNote';
import { type LineRow, toLineRows } from '../lib/toLineRows';

const COLUMNS: TableColumn[] = [
  { label: 'Línea', width: '60px' },
  { label: 'Hacia' },
  { label: 'Horario', width: '116px' },
];

function toTableRow(row: LineRow): TableRow {
  return {
    cells: [
      {
        tag: { label: row.label, variant: row.isNight ? 'inverse' : 'default', ring: row.isNight },
      },
      { text: row.towards, strong: true },
      { text: row.schedule, note: scheduleNote(row) || undefined },
    ],
  };
}

export function CardLines({ lines }: { lines: readonly BusLine[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-section text-fg">Líneas de esta parada · horario de hoy</h3>
      <Table
        caption="Líneas de la parada y horario de hoy"
        columns={COLUMNS}
        rows={toLineRows(lines).map(toTableRow)}
      />
    </section>
  );
}
