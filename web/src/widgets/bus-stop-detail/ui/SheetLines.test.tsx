import { render, screen, within } from '@testing-library/react';
import type { BusLine } from '@/entities/bus-stop';
import { expectNoAxeViolations } from '../../../../test/axe';
import { SheetLines } from './SheetLines';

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

function linesList() {
  return screen.getByRole('list', { name: 'Líneas de la parada' });
}

function lineItem(towards: string) {
  return within(linesList()).getByText(towards).closest('li') as HTMLElement;
}

describe('SheetLines', () => {
  it('heads the list with the lines of the stop and today’s schedule', () => {
    render(<SheetLines lines={[day, night]} />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Líneas de esta parada · horario de hoy' }),
    ).toBeInTheDocument();
  });

  it('gives each line a row with where it goes, its schedule and its frequency', () => {
    render(<SheetLines lines={[day, night]} />);

    expect(within(linesList()).getAllByRole('listitem')).toHaveLength(2);
    const dayItem = lineItem('Hacia Legazpi');
    expect(within(dayItem).getByText('3')).toBeInTheDocument();
    expect(within(dayItem).getByText('06:30–23:00 · cada 8–15 min')).toBeInTheDocument();
  });

  it('says in text that a night line is a night line, and only on night lines', () => {
    render(<SheetLines lines={[day, night]} />);

    expect(within(lineItem('Hacia Puerta del Sol')).getByText('Nocturno')).toBeInTheDocument();
    expect(within(linesList()).getAllByText('Nocturno')).toHaveLength(1);
  });

  it('shows only the schedule when the frequency is unknown', () => {
    const unknown = { ...day, minFrequencyMinutes: null, maxFrequencyMinutes: null };

    render(<SheetLines lines={[unknown]} />);

    expect(within(lineItem('Hacia Legazpi')).getByText('06:30–23:00')).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = render(<SheetLines lines={[day, night]} />);

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });
});
