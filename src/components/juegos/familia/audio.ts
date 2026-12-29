"use client"

/** Suena el audio de una palabra (si está publicado en el diccionario). */
const cache = new Map<string, string | null>()

export async function audioDe(palabra: string): Promise<string | null> {
  if (cache.has(palabra)) return cache.get(palabra) ?? null
  try {
    const r = await fetch(`/api/dictionary/search?q=${encodeURIComponent(palabra)}`)
    const d = (await r.json()) as { results?: { nasaYuwe: string; audioUrl?: string | null }[] }
    const url = d.results?.find((x) => x.nasaYuwe === palabra && x.audioUrl)?.audioUrl ?? null
    cache.set(palabra, url)
    return url
  } catch {
    return null
  }
}

export function sonar(palabra: string) {
  void audioDe(palabra).then((url) => {
    if (!url || typeof Audio === "undefined") return
    try {
      void new Audio(url).play().catch(() => undefined)
    } catch {
      // sin audio
    }
  })
}
