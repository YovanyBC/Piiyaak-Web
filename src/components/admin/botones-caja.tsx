"use client"

import { cambiarCaja, type Caja } from "@/lib/mayusculas"

const OPCIONES: [Caja, string, string][] = [
  ["primera", "Aa", "Primera letra en mayúscula"],
  ["minusculas", "aa", "Todo en minúscula"],
  ["mayusculas", "AA", "Todo en mayúscula"],
]

/** Botones pequeños para cambiar mayúsculas/minúsculas de una forma. */
export function BotonesCaja({ valor, onCambio, disabled }: { valor: string; onCambio: (v: string) => void; disabled?: boolean }) {
  return (
    <span className="inline-flex shrink-0 overflow-hidden rounded-md border text-xs">
      {OPCIONES.map(([caja, texto, titulo]) => (
        <button
          key={caja}
          type="button"
          disabled={disabled || !valor}
          title={titulo}
          aria-label={titulo}
          onClick={() => onCambio(cambiarCaja(valor, caja))}
          className="px-2 py-1 hover:bg-surface-container-high disabled:opacity-40"
        >
          {texto}
        </button>
      ))}
    </span>
  )
}
