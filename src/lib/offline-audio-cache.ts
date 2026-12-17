/**
 * Offline Audio Cache Service
 * Uses the Cache API to store audio files for offline playback.
 * This module is client-only — do not import from server-side code.
 */

/**
 * Por qué hay dos cachés: `piiyaak-audio-v1` es la que usa el service worker
 * (public/sw.js) para servir los audios sin conexión, así que guardamos ahí.
 * `nasa-yuwe-audio-v1` es la antigua: solo se lee y se limpia.
 *
 * Los audios viven en Cloudflare R2, que no envía CORS: un fetch normal
 * falla («Failed to fetch») y por eso la descarga nunca terminaba. Igual que
 * el sync de medios (lib/media-sync.ts), se pide en modo no-cors: la
 * respuesta es opaca (no se puede leer), pero se puede guardar y el SW la
 * sirve al <audio> cuando no hay conexión.
 */
const CACHE_NAME = "piiyaak-audio-v1";
const LEGACY_CACHE_NAME = "nasa-yuwe-audio-v1";

/**
 * Check if the Cache API is available (client-side only)
 */
function isCacheAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    "caches" in window &&
    typeof caches.open === "function"
  );
}

async function openCache(name: string): Promise<Cache | null> {
  if (!isCacheAvailable()) return null;
  try {
    return await caches.open(name);
  } catch {
    return null;
  }
}

function isSameOrigin(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    return typeof location !== "undefined" && new URL(url).origin === location.origin;
  } catch {
    return false;
  }
}

async function matchAny(audioUrl: string): Promise<Response | undefined> {
  for (const name of [CACHE_NAME, LEGACY_CACHE_NAME]) {
    const cache = await openCache(name);
    if (!cache) continue;
    try {
      const hit = await cache.match(audioUrl);
      if (hit) return hit;
    } catch {
      // probar la siguiente
    }
  }
  return undefined;
}

/**
 * Descarga el audio y lo guarda para usarlo sin conexión.
 * @returns true si quedó guardado
 */
export async function cacheAudio(audioUrl: string): Promise<boolean> {
  const cache = await openCache(CACHE_NAME);
  if (!cache) return false;

  try {
    const sameOrigin = isSameOrigin(audioUrl);
    const response = await fetch(audioUrl, { mode: sameOrigin ? "cors" : "no-cors" });
    // Opaca (otro origen sin CORS): status 0 y ok=false, pero es válida.
    if (!response.ok && response.type !== "opaque") return false;
    await cache.put(audioUrl, response.clone());
    return true;
  } catch {
    return false;
  }
}

/** ¿Está guardado este audio para usarlo sin conexión? */
export async function isAudioCached(audioUrl: string): Promise<boolean> {
  return !!(await matchAny(audioUrl));
}

/**
 * URL blob del audio guardado, para el <audio>. Devuelve null si no está
 * guardado o si la respuesta es opaca (no se puede leer): en ese caso se usa
 * la URL original y el service worker la sirve desde la caché sin conexión.
 * Quien llama debe revocar la URL blob al terminar.
 */
export async function getCachedAudioBlobUrl(
  audioUrl: string
): Promise<string | null> {
  try {
    const response = await matchAny(audioUrl);
    if (!response || response.type === "opaque") return null;
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

/** Quita el audio de las cachés (la actual y la antigua). */
export async function removeCachedAudio(audioUrl: string): Promise<boolean> {
  if (!isCacheAvailable()) return false;
  try {
    for (const name of [CACHE_NAME, LEGACY_CACHE_NAME]) {
      const cache = await openCache(name);
      await cache?.delete(audioUrl);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Get storage usage information for the current origin.
 * Returns null if the Storage API is unavailable.
 */
export async function getCacheStorageUsage(): Promise<{
  usedMB: number;
  quotaMB: number;
  percentUsed: number;
} | null> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    !navigator.storage.estimate
  ) {
    return null;
  }

  try {
    const estimate = await navigator.storage.estimate();
    const usedMB = (estimate.usage ?? 0) / (1024 * 1024);
    const quotaMB = (estimate.quota ?? 0) / (1024 * 1024);
    const percentUsed = quotaMB > 0 ? (usedMB / quotaMB) * 100 : 0;

    return {
      usedMB: Math.round(usedMB * 100) / 100,
      quotaMB: Math.round(quotaMB * 100) / 100,
      percentUsed: Math.round(percentUsed * 100) / 100,
    };
  } catch {
    return null;
  }
}
