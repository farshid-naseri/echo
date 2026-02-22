'use client';

// EchoEnglish - Online Status Hook

import { useSyncExternalStore } from 'react';

// Get server snapshot (always online for SSR)
function getServerSnapshot(): boolean {
  return true;
}

// Subscribe to online/offline events
function subscribeToOnlineStatus(callback: () => void): () => void {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

// Get current snapshot
function getOnlineSnapshot(): boolean {
  return navigator.onLine;
}

export function useOnlineStatus() {
  const isOnline = useSyncExternalStore(
    subscribeToOnlineStatus,
    getOnlineSnapshot,
    getServerSnapshot
  );

  return { isOnline };
}
