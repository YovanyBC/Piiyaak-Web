"use client"

import { useEffect, useState } from "react"
import { ChevronDown, Shapes } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useVerForma } from "@/lib/preferencias-caja"
import type { FormaPublica } from "@/lib/gramatica/datos"

/** Formas registradas de la palabra (conjugaciones dichas por hablantes). Solo aparece si hay. */
export function FormasFicha({ fichaId }: { fichaId: string }) {
  const [formas, setFormas] = useState<FormaPublica[]>([])
  const [todas, setTodas] = useState(false)
  const verForma = useVerForma()
  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => fetch(`/api/gramatica/formas?ficha=${encodeURIComponent(fichaId)}`))
      .then((r) => (r?.ok ? r.json() : { formas: [] }))
      .then((d: { formas?: FormaPublica[] }) => vivo && setFormas(d.formas ?? []))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [fichaId])
  if (formas.length === 0) return null
  const visibles = todas ? formas : formas.slice(0, 6)
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Shapes className="h-4 w-4 text-primary" aria-hidden />
        Formas de la palabra
      </h3>
      <ul className="grid gap-1 sm:grid-cols-2">
        {visibles.map((f) => (
          <li key={f.id} className="rounded-md bg-surface-container-high px-3 py-1.5">
            <span lang="pbb" className="font-semibold text-primary">
              {verForma(f.forma)}
            </span>
            <span className="text-sm text-foreground"> — {f.significado || f.rasgos}</span>
            {f.significado && f.rasgos && <span className="block text-2xs text-muted-foreground">{f.rasgos}</span>}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {formas.length > 6 && (
          <Button variant="ghost" size="sm" className="h-8 gap-1 px-2 text-xs" onClick={() => setTodas((t) => !t)} aria-expanded={todas}>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${todas ? "rotate-180" : ""}`} aria-hidden />
            {todas ? "Ver menos" : `Ver todas (${formas.length})`}
          </Button>
        )}
        <span className="text-2xs text-muted-foreground">
          {formas[0]!.etiqueta}. <a href="/gramatica/piezas" className="underline underline-offset-2">Sufijos y prefijos</a>
        </span>
      </div>
    </div>
  )
}
