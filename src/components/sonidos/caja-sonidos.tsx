"use client"

import { BotonLetra } from "@/components/boton-letra"
import { CopyButton } from "@/components/copy-button"
import { cambiarCaja, type Caja } from "@/lib/mayusculas"
import { usePreferenciaCaja, type Ambito } from "@/lib/preferencias-caja"

/** El tablero usa la preferencia «sonidos» (por defecto Aa), la misma de Preferencias. */
export function CajaProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

export function useCaja() {
  const [caja, setCaja] = usePreferenciaCaja("sonidos")
  return { caja, setCaja }
}

const OPCIONES: { c: Caja; t: string; d: string }[] = [
  { c: "minusculas", t: "aa", d: "Minúsculas" },
  { c: "primera", t: "Aa", d: "Mayúscula inicial" },
  { c: "mayusculas", t: "AA", d: "Mayúsculas" },
]

export function SelectorCaja({ ambito = "sonidos", etiqueta = "Ver las letras en" }: { ambito?: Ambito; etiqueta?: string }) {
  const [caja, setCaja] = usePreferenciaCaja(ambito)
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex overflow-hidden rounded-lg border">
      {OPCIONES.map((o) => (
        <button
          key={o.c}
          type="button"
          title={o.d}
          aria-label={o.d}
          aria-pressed={caja === o.c}
          onClick={() => setCaja(o.c)}
          className={`px-3 py-1.5 font-serif text-sm font-bold ${caja === o.c ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
        >
          {o.t}
        </button>
      ))}
    </div>
  )
}

/** Letra del tablero en la caja elegida, con su sonido y botón de copiar. */
export function LetraTablero({ letra, audio }: { letra: string; audio: string | null }) {
  const { caja } = useCaja()
  const vista = cambiarCaja(letra, caja)
  return (
    <div className="flex w-full items-center gap-0.5">
      <BotonLetra letra={vista} audio={audio} />
      <CopyButton text={vista} label="Copiar" className="h-7 w-7 shrink-0" />
    </div>
  )
}

/** Texto corto (encabezado de fila) en la caja elegida. */
export function TextoCaja({ texto }: { texto: string }) {
  const { caja } = useCaja()
  return <>{cambiarCaja(texto, caja)}</>
}
