import {
  BUS_FAVORITES_OPEN_STORAGE_KEY,
  BUS_FAVORITES_STORAGE_KEY,
  FAVORITES_OPEN_STORAGE_KEY,
  FAVORITES_STORAGE_KEY,
} from '@/shared/config';

// BiciMAD stations and bus stops share numbers ("72" is both), so each keeps its own list, and
// its own fold of the list.
export type FavoriteService = 'bicimad' | 'bus';

export const FAVORITES_KEYS = {
  bicimad: FAVORITES_STORAGE_KEY,
  bus: BUS_FAVORITES_STORAGE_KEY,
} as const satisfies Record<FavoriteService, string>;

export const FAVORITES_OPEN_KEYS = {
  bicimad: FAVORITES_OPEN_STORAGE_KEY,
  bus: BUS_FAVORITES_OPEN_STORAGE_KEY,
} as const satisfies Record<FavoriteService, string>;
