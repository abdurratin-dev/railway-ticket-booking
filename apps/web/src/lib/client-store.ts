import { useSyncExternalStore } from 'react';

/**
 * Minimal external store for browser-storage-backed state (AGENTS.md §3:
 * no `any`, validated reads). `useSyncExternalStore` gives correct SSR
 * hydration without setState-in-effect: the server snapshot renders first,
 * then React re-renders with the client snapshot automatically.
 */

export type StoreListener = () => void;

export interface StoreOptions<T> {
  /** Value used on the server and before any client state exists. */
  server: T;
  /** Read + validate persisted state on first client access. */
  load: () => T;
  /** Persist on every `set`. */
  save: (value: T) => void;
}

export interface Store<T> {
  get: () => T;
  getServer: () => T;
  /** Replace the value, persist it, and notify subscribers. */
  set: (next: T) => void;
  subscribe: (listener: StoreListener) => () => void;
}

export function createStore<T>(options: StoreOptions<T>): Store<T> {
  let value: T = typeof window === 'undefined' ? options.server : options.load();
  const listeners = new Set<StoreListener>();

  return {
    get: () => value,
    getServer: () => options.server,
    set: (next) => {
      value = next;
      try {
        options.save(next);
      } catch {
        // Storage can be unavailable (private mode, quota) — state still works in-memory.
      }
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Subscribe a component to a store (server renders `store.getServer()`). */
export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}
