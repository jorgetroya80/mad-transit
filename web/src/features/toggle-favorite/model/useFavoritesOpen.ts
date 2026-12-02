import { useLocalStorage } from '@/shared/lib';
import { FAVORITES_OPEN_KEYS, type FavoriteService } from './storageKeys';

function parseOpen(raw: unknown): boolean | undefined {
  return typeof raw === 'boolean' ? raw : undefined;
}

// Whether the favorites section is unfolded. Kept in storage, not in the disclosure, so the fold
// survives a reload.
export function useFavoritesOpen(service: FavoriteService) {
  return useLocalStorage(FAVORITES_OPEN_KEYS[service], parseOpen, true);
}
