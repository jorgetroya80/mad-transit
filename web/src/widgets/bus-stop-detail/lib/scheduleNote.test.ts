import type { LineRow } from './toLineRows';
import { scheduleNote } from './scheduleNote';

const day: LineRow = {
  label: '3',
  isNight: false,
  towards: 'Legazpi',
  schedule: '06:30–23:00',
  frequency: '8–15 min',
};

const night: LineRow = {
  label: 'N1',
  isNight: true,
  towards: 'Puerta del Sol',
  schedule: '23:30–05:30',
  frequency: '20–35 min',
};

describe('scheduleNote', () => {
  it('gives the frequency of a day line', () => {
    expect(scheduleNote(day)).toBe('cada 8–15 min');
  });

  it('adds that a night line is a night line', () => {
    expect(scheduleNote(night)).toBe('cada 20–35 min · Nocturno');
  });

  it('leaves the frequency out when there is no data', () => {
    expect(scheduleNote({ ...day, frequency: 'Sin datos' })).toBe('');
    expect(scheduleNote({ ...night, frequency: 'Sin datos' })).toBe('Nocturno');
  });
});
