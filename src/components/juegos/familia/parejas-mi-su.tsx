"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { mazoMemoria, PAREJAS_MEMORIA } from "@/lib/juegos-familia"
import { sonar } from "./audio"

type Carta = ReturnType<typeof mazoMemoria>[number]

/** Juego 3 · Parejas: mi y su — memoria con 6 parejas por ronda. */
export function ParejasMiSu() {
  const [mazo, setMazo] = useState<Carta[]>([])
  const [abiertas, setAbiertas] = useState<string[]>([])
  const [hechas, setHechas] = useState<string[]>([])
  const [ultima, setUltima] = useState<string | null>(null)
  const nueva = () => {
    setMazo(mazoMemoria())
    setAbiertas([])
    setHechas([])
    setUltima(null)
  }
  useEffect(nueva, [])

  const tocar = (c: Carta) => {
    if (abiertas.length === 2 || abiertas.includes(c.clave) || hechas.includes(c.pareja)) return
    const ab = [...abiertas, c.clave]
    setAbiertas(ab)
    if (ab.length === 2) {
      const [a, b] = ab.map((k) => mazo.find((x) => x.clave === k)!)
      if (a!.pareja === b!.pareja) {
        setHechas((h) => [...h, a!.pareja])
        setUltima(a!.pareja)
        sonar(a!.dueno === "mi" ? a!.texto : b!.texto)
        setAbiertas([])
      } else setTimeout(() => setAbiertas([]), 900)
    }
  }
  const info = PAREJAS_MEMORIA.find((p) => p.id === ultima)
  const fin = mazo.length > 0 && hechas.length * 2 === mazo.length

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Junta la forma con «mi» y la forma con «su» de la misma persona.</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {mazo.map((c) => {
          const visible = abiertas.includes(c.clave) || hechas.includes(c.pareja)
          return (
            <button
              key={c.clave}
              type="button"
              onClick={() => tocar(c)}
              aria-label={visible ? `${c.texto} (${c.dueno})` : "Tarjeta boca abajo"}
              className={`flex min-h-20 items-center justify-center rounded-xl border-2 p-2 text-lg font-bold transition ${
                hechas.includes(c.pareja) ? "border-[#496B55] bg-[#D4E4D4]" : visible ? "border-[#c4ac82] bg-[#ECE2CC]" : "border-[#173F35] bg-[#173F35] text-[#f5f0e6]"
              }`}
              lang={visible ? "pbb" : undefined}
            >
              {visible ? c.texto : "?"}
            </button>
          )
        })}
      </div>
      {info && (
        <p className="rounded-lg bg-[#D4E4D4] p-2 text-sm" aria-live="polite">
          <b lang="pbb">{info.mio}</b> · mi {info.corto} — <b lang="pbb">{info.suyo}</b> · su {info.corto}
        </p>
      )}
      {fin && (
        <div className="flex items-center gap-3">
          <span className="font-semibold text-secondary">¡Encontraste las 6 parejas!</span>
          <Button onClick={nueva}>Otra ronda</Button>
        </div>
      )}
    </div>
  )
}
