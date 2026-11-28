import { render, screen, within } from '@testing-library/react';
import type { BusLine } from '@/entities/bus-stop';
import { expectNoAxeViolations } from '../../../../test/axe';
import { CardLines } from './CardLines';

const TABLE_NAME = 'Líneas de la parada y horario de hoy';

const day: BusLine = {
  label: '3',
  headerA: 'Puerta del Sol',
  headerB: 'Legazpi',
  direction: 'B',
  firstBus: '06:30',
  lastBus: '23:00',
  minFrequencyMinutes: 8,
  maxFrequencyMinutes: 15,
};

const night: BusLine = {
  label: 'N1',
  headerA: 'Puerta del Sol',
  headerB: 'Cibeles',
  direction: 'A',
  firstBus: '23:30',
  lastBus: '05:30',
  minFrequencyMinutes: 20,
  maxFrequencyMinutes: 35,
};

function renderCardLines() {
  return render(<CardLines lines={[day, night]} />);
}

function linesTable() {
  return screen.getByRole('table', { name: TABLE_NAME });
}

function lineRow(label: string) {
  return within(linesTable()).getByRole('rowheader', { name: label }).closest('tr') as HTMLElement;
}

describe('CardLines', () => {
  it('heads the table with the lines of the stop and today’s schedule', () => {
    renderCardLines();

    expect(
      screen.getByRole('heading', { level: 3, name: 'Líneas de esta parada · horario de hoy' }),
    ).toBeInTheDocument();
  });

  it('shows the line, where it goes and its schedule as columns', () => {
    renderCardLines();

    const headers = within(linesTable()).getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual(['Línea', 'Hacia', 'Horario']);
  });

  it('gives each line a row with its schedule and frequency', () => {
    renderCardLines();

    expect(within(linesTable()).getAllByRole('rowheader')).toHaveLength(2);
    const dayRow = lineRow('3');
    expect(dayRow).toHaveTextContent('Legazpi');
    expect(dayRow).toHaveTextContent('06:30–23:00');
    expect(dayRow).toHaveTextContent('cada 8–15 min');
  });

  it('says in text that a night line is a night line', () => {
    renderCardLines();

    expect(within(lineRow('N1')).getByText('cada 20–35 min · Nocturno')).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderCardLines();

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });
});
