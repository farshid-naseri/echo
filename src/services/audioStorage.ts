// EchoEnglish - Audio Storage Service (Session-based Memory Cache)
// Audio is only cached for the current session, not persisted across sessions

// In-memory cache for the current session only
const sessionAudioCache = new Map<string, Blob>();

// Current session ID to track when to clear cache
let currentSessionId: string | null = null;

// Initialize or reset session cache
export function initSessionCache(sessionId: string): void {
  if (currentSessionId !== sessionId) {
    // New session - clear old cache
    sessionAudioCache.clear();
    currentSessionId = sessionId;
  }
}

// Clear the current session cache
export function clearSessionCache(): void {
  sessionAudioCache.clear();
  currentSessionId = null;
}

// Save audio blob to session cache
export async function saveAudio(key: string, blob: Blob): Promise<void> {
  sessionAudioCache.set(key, blob);
}

// Get audio blob from session cache
export async function getAudio(key: string): Promise<Blob | null> {
  return sessionAudioCache.get(key) || null;
}

// Delete audio from session cache
export async function deleteAudio(key: string): Promise<void> {
  sessionAudioCache.delete(key);
}

// Clear all audio (for manual clearing)
export async function clearAllAudio(): Promise<void> {
  sessionAudioCache.clear();
  currentSessionId = null;
}

// Get the storage size (approximate)
export async function getStorageSize(): Promise<number> {
  let totalSize = 0;
  sessionAudioCache.forEach((blob) => {
    totalSize += blob.size;
  });
  return totalSize;
}

// Check if audio exists
export async function hasAudio(key: string): Promise<boolean> {
  return sessionAudioCache.has(key);
}

// Get all keys
export async function getAllAudioKeys(): Promise<string[]> {
  return Array.from(sessionAudioCache.keys());
}

// Get cache count
export function getCacheCount(): number {
  return sessionAudioCache.size;
}
