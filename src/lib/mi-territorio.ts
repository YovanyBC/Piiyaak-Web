"use client"

/**
 * «Mi territorio» en el navegador: se guarda en este dispositivo y avisa a
 * los componentes cuando cambia. Vacío = escritura principal de cada ficha.
 */
import { useEffect, useState } from "react"

const CLAVE = "piiyaak:mi-territorio"
const EVENTO = "piiyaak:mi-territorio"
/** Sin elección, se muestra Kwẽe Zi'j (la escritura principal de las fichas). */
export const TERRITORIO_POR_DEFECTO = "wila"

export function leerMiTerritorio(): string | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(CLAVE) || null
  } catch {
    return null
  }
}

export function guardarMiTerritorio(id: string | null) {
  try {
    if (id) window.localStorage.setItem(CLAVE, id)
    else window.localStorage.removeItem(CLAVE)
  } catch {
    // sin almacenamiento: solo dura esta visita
  }
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: id }))
}

/** Agrega ?territorio=… a una URL de la API si hay territorio escogido. */
export function conTerritorio(url: string, territorio: string | null = leerMiTerritorio()) {
  if (!territorio) return url
  return `${url}${url.includes("?") ? "&" : "?"}territorio=${encodeURIComponent(territorio)}`
}

export function useMiTerritorio(): [string | null, (id: string | null) => void] {
  const [t, setT] = useState<string | null>(null)
  useEffect(() => {
    setT(leerMiTerritorio())
    const on = (e: Event) => setT((e as CustomEvent<string | null>).detail ?? null)
    window.addEventListener(EVENTO, on)
    return () => window.removeEventListener(EVENTO, on)
  }, [])
  return [t, guardarMiTerritorio]
}
