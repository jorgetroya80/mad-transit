import { useCallback } from 'react';
import { BUS_FAVORITES_STORAGE_KEY, FAVORITES_STORAGE_KEY } from '@/shared/config';
import { useLocalStorage } from '@/shared/lib';
import { parseFavorites } from './parseFavorites';

// BiciMAD stations and bus stops share numbers ("72" is both), so each keeps its own list.
export type FavoriteService = 'bicimad' | 'bus';

const STORAGE_KEYS = {
  bicimad: FAVORITES_STORAGE_KEY,
  bus: BUS_FAVORITES_STORAGE_KEY,
} as const satisfies Record<FavoriteService, string>;

const NO_FAVORITES: readonly string[] = [];

export type Favorites = {
  favorites: readonly string[];
  isFavorite: (number: string) => boolean;
  toggle: (number: string) => void;
};

export function useFavorites(service: FavoriteService): Favorites {
  const [favorites, setFavorites] = useLocalStorage(
    STORAGE_KEYS[service],
    parseFavorites,
    NO_FAVORITES,
  );

  const isFavorite = useCallback((number: string) => favorites.includes(number), [favorites]);

  const toggle = useCallback(
    (number: string) =>
      setFavorites(
        favorites.includes(number)
          ? favorites.filter((favorite) => favorite !== number)
          : [...favorites, number],
      ),
    [favorites, setFavorites],
  );

  return { favorites, isFavorite, toggle };
}
