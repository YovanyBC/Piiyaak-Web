"use client"

import { useState, type ReactNode } from "react"
import { Check, MessageSquareText, PencilLine } from "lucide-react"
import type { Voto } from "@/lib/fichas/aportes"

const boton = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-2 px-3 text-sm font-semibold transition-colors"
export const campoTexto = "w-full rounded-xl border border-input bg-background px-3 py-2 text-base"

/** Una parte de la ficha (dibujo, Nasa Yuwe o español) con sus botones. */
export function Parte(p: {
  nombre: string
  children: ReactNode
  voto: Voto | null
  onVoto: (v: Voto | null) => void
  comentario: string | null
  onComentario: (t: string) => void
  sugerencia?: { valor: string | null; onCambio: (t: string) => void; etiqueta: string; nasa?: boolean }
  textoCambiar?: string
}) {
  const [abierto, setAbierto] = useState(!!p.comentario)
  const campo = (
    <textarea
      rows={2}
      aria-label={`Comentario sobre ${p.nombre}`}
      placeholder={p.voto === "CAMBIAR" && !p.sugerencia ? "¿Qué habría que cambiar?" : "Su comentario"}
      className={campoTexto}
      value={p.comentario ?? ""}
      onChange={(e) => p.onComentario(e.target.value)}
    />
  )
  return (
    <section aria-label={p.nombre} className="rounded-3xl border bg-card p-4 shadow-sm">
      {p.children}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          aria-pressed={p.voto === "BIEN"}
          onClick={() => p.onVoto(p.voto === "BIEN" ? null : "BIEN")}
          className={`${boton} ${p.voto === "BIEN" ? "border-montana bg-montana text-crema dark:border-amarillo-tierra dark:bg-amarillo-tierra dark:text-montana-deep" : "border-input hover:bg-muted"}`}
        >
          <Check className="h-5 w-5" aria-hidden />
          Está bien
        </button>
        <button
          type="button"
          aria-pressed={p.voto === "CAMBIAR"}
          onClick={() => p.onVoto(p.voto === "CAMBIAR" ? null : "CAMBIAR")}
          className={`${boton} ${p.voto === "CAMBIAR" ? "border-[#9a4f2c] bg-[#9a4f2c] text-white" : "border-input hover:bg-muted"}`}
        >
          <PencilLine className="h-5 w-5" aria-hidden />
          {p.textoCambiar ?? "Cambiar"}
        </button>
        <button
          type="button"
          aria-expanded={abierto}
          aria-label={`Comentar ${p.nombre}`}
          onClick={() => setAbierto(!abierto)}
          className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${p.comentario ? "border-amarillo-tierra bg-amarillo-tierra text-montana-deep" : "border-input hover:bg-muted"}`}
        >
          <MessageSquareText className="h-5 w-5" aria-hidden />
        </button>
      </div>
      {p.voto === "CAMBIAR" && p.sugerencia && (
        <label className="mt-3 block text-sm font-medium">
          {p.sugerencia.etiqueta}
          <input
            lang={p.sugerencia.nasa ? "pbb" : "es"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={`${campoTexto} mt-1`}
            value={p.sugerencia.valor ?? ""}
            onChange={(e) => p.sugerencia!.onCambio(e.target.value)}
          />
          {p.sugerencia.nasa && (
            <span className="mt-2 flex flex-wrap gap-1.5">
              {["ã", "ẽ", "ĩ", "ũ", "ç", "'"].map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-label={`Poner ${l === "'" ? "saltillo" : l}`}
                  className="h-11 min-w-11 rounded-lg border bg-muted px-3 text-lg font-semibold"
                  onClick={() => p.sugerencia!.onCambio((p.sugerencia!.valor ?? "") + l)}
                >
                  {l}
                </button>
              ))}
            </span>
          )}
        </label>
      )}
      {(abierto || (p.voto === "CAMBIAR" && !p.sugerencia)) && <div className="mt-3">{campo}</div>}
    </section>
  )
}
