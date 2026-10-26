import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RegistrySearchItem } from '@/types/mobile-api';

// Search results are passed to the detail screen through this cache; there is
// no public endpoint that fetches a single registry record by id.
const results = new Map<string, RegistrySearchItem>();

export function rememberRegistryResults(items: RegistrySearchItem[]) {
  for (const item of items) results.set(item.id, item);
}

export function getRegistryResult(id: string) {
  return results.get(id) ?? null;
}

const RECENT_KEY = '@catcher/registry_recent';
const MAX_RECENT = 6;

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(RECENT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(query: string) {
  const current = await getRecentSearches();
  const next = [query, ...current.filter((value) => value.toLowerCase() !== query.toLowerCase())].slice(0, MAX_RECENT);
  try {
    await AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Recent searches are a convenience; ignore storage failures.
  }
  return next;
}

export async function clearRecentSearches() {
  try {
    await AsyncStorage.removeItem(RECENT_KEY);
  } catch {
    // ignore
  }
}
