import { act, renderHook } from '@testing-library/react';
import { BUS_FAVORITES_OPEN_STORAGE_KEY, FAVORITES_OPEN_STORAGE_KEY } from '@/shared/config';
import { useFavoritesOpen } from './useFavoritesOpen';

describe('useFavoritesOpen', () => {
  afterEach(() => localStorage.clear());

  it('starts open', () => {
    const { result } = renderHook(() => useFavoritesOpen('bus'));

    expect(result.current[0]).toBe(true);
  });

  it('keeps the fold of each service under its own key', () => {
    const stations = renderHook(() => useFavoritesOpen('bicimad'));
    const stops = renderHook(() => useFavoritesOpen('bus'));

    act(() => stops.result.current[1](false));

    expect(stops.result.current[0]).toBe(false);
    expect(stations.result.current[0]).toBe(true);
    expect(localStorage.getItem(BUS_FAVORITES_OPEN_STORAGE_KEY)).toBe('false');
    expect(localStorage.getItem(FAVORITES_OPEN_STORAGE_KEY)).toBeNull();
  });

  it('ignores a stored value that is not a boolean', () => {
    localStorage.setItem(FAVORITES_OPEN_STORAGE_KEY, '"folded"');

    const { result } = renderHook(() => useFavoritesOpen('bicimad'));

    expect(result.current[0]).toBe(true);
  });
});
