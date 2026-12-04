import { useSyncExternalStore } from 'react';

// The admin token is kept in sessionStorage: it survives reloads in this tab and is discarded when the tab closes.
// It is never in localStorage. The CSP and the no-raw-HTML rule limit what a script injection could read.
const KEY = 'admin-token';
const listeners = new Set<() => void>();

function read(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

let token: string | null = read();

function emit() {
  listeners.forEach((l) => l());
}

export const auth = {
  getToken: () => token,
  set(next: string) {
    token = next;
    try {
      sessionStorage.setItem(KEY, next);
    } catch {
      /* storage unavailable: keep the token in memory only */
    }
    emit();
  },
  clear() {
    if (token === null) return;
    token = null;
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useIsAuthenticated(): boolean {
  return useSyncExternalStore(auth.subscribe, () => auth.getToken() !== null, () => false);
}
