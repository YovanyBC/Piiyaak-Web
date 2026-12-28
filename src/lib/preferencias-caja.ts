"use client"

/**
 * Preferencias de mayúsculas, guardadas en este dispositivo (sin cuenta):
 * - palabras: cómo se ven y se copian las formas en fichas y vistas previas.
 *   «Aa» deja la forma tal como está escrita.
 * - sonidos: el tablero de letras (por defecto Aa).
 */
import { useCallback, useSyncExternalStore } from "react"
import { cambiarCaja, type Caja } from "@/lib/mayusculas"

export type Ambito = "palabras" | "sonidos"
const CLAVES: Record<Ambito, string> = { palabras: "piiyaak-caja-palabras", sonidos: "piiyaak-caja-sonidos" }
const EVENTO = "piiyaak-caja"
const POR_DEFECTO: Caja = "primera"

const valida = (v: unknown): v is Caja => v === "minusculas" || v === "mayusculas" || v === "primera"

function leer(ambito: Ambito): Caja {
  try {
    const v = localStorage.getItem(CLAVES[ambito])
    return valida(v) ? v : POR_DEFECTO
  } catch {
    return POR_DEFECTO
  }
}

function suscribir(cb: () => void) {
  window.addEventListener(EVENTO, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENTO, cb)
    window.removeEventListener("storage", cb)
  }
}

export function usePreferenciaCaja(ambito: Ambito): [Caja, (c: Caja) => void] {
  const caja = useSyncExternalStore(suscribir, () => leer(ambito), () => POR_DEFECTO)
  const set = useCallback(
    (c: Caja) => {
      try {
        localStorage.setItem(CLAVES[ambito], c)
      } catch {}
      window.dispatchEvent(new Event(EVENTO))
    },
    [ambito]
  )
  return [caja, set]
}

/** Forma en la caja elegida. «Aa» respeta lo escrito (nombres propios, frases). */
export function verForma(texto: string, caja: Caja): string {
  if (!texto || caja === "primera") return texto
  return cambiarCaja(texto, caja)
}

/** Atajo para componentes: la forma ya en la preferencia de «palabras». */
export function useVerForma() {
  const [caja] = usePreferenciaCaja("palabras")
  return useCallback((t: string) => verForma(t, caja), [caja])
}
