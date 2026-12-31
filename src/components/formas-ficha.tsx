"use client"

import { useEffect, useState } from "react"
import { ChevronDown, Shapes } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useVerForma } from "@/lib/preferencias-caja"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"
import { coincidenciaDe } from "@/lib/buscar/ultima"
import type { GrupoConjugacion } from "@/lib/gramatica/conjugaciones"
import type { FormaPublica } from "@/lib/gramatica/datos"

/** Formas registradas de la palabra (dichas por hablantes) y, en un desplegable, las conjugaciones que arman las reglas. */
export function FormasFicha({ fichaId }: { fichaId: string }) {
  const [formas, setFormas] = useState<FormaPublica[]>([])
  const [grupos, setGrupos] = useState<GrupoConjugacion[]>([])
  const [todas, setTodas] = useState(false)
  const buscada = coincidenciaDe(fichaId)
  const claveBuscada = buscada && (buscada.tipo === "forma" || buscada.tipo === "conjugacion") ? claveBusqueda(buscada.texto) : null
  const verForma = useVerForma()
  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => fetch(`/api/gramatica/formas?ficha=${encodeURIComponent(fichaId)}`))
      .then((r) => (r?.ok ? r.json() : { formas: [] }))
      .then((d: { formas?: FormaPublica[]; conjugaciones?: GrupoConjugacion[] }) => {
        if (!vivo) return
        setFormas(d.formas ?? [])
        setGrupos(d.conjugaciones ?? [])
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [fichaId])
  if (formas.length === 0 && grupos.length === 0) return null
  const total = grupos.reduce((n, g) => n + g.formas.length, 0)
  const esBuscada = (f: string) => claveBuscada !== null && claveBusqueda(f) === claveBuscada
  const marca = "ring-2 ring-terracota"
  const visibles = todas || formas.some((f, i) => i >= 6 && esBuscada(f.forma)) ? formas : formas.slice(0, 6)
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Shapes className="h-4 w-4 text-primary" aria-hidden />
        Formas de la palabra
      </h3>
      <ul className="grid gap-1 sm:grid-cols-2">
        {visibles.map((f) => (
          <li key={f.id} className={`rounded-md bg-surface-container-high px-3 py-1.5 ${esBuscada(f.forma) ? marca : ""}`}>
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
          {formas[0] ? `${formas[0].etiqueta}. ` : ""}<a href="/gramatica/piezas" className="underline underline-offset-2">Sufijos y prefijos</a>
        </span>
      </div>
      {total > 0 && (
        <details className="group/conj rounded-lg border border-outline-variant/60 px-3 py-2" open={grupos.some((g) => g.formas.some((c) => esBuscada(c.forma))) || undefined}>
          <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open/conj:rotate-180" aria-hidden />
            Todas las conjugaciones ({total})
          </summary>
          <p className="mt-1 text-2xs text-muted-foreground">
            Armadas con las reglas de Kwẽe Zi&apos;j. Propuesta PIIYAAK, sin validar: si un hablante lo dice distinto, vale lo que dice el hablante.
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {grupos.map((g) => (
              <section key={g.id} className="min-w-0">
                <h4 className="text-xs font-semibold text-muted-foreground">{g.nombre}</h4>
                <ul className="mt-1">
                  {g.formas.map((c) => (
                    <li key={c.forma + c.persona} className={`flex flex-wrap items-baseline gap-x-2 rounded px-1 text-sm ${esBuscada(c.forma) ? marca : ""}`}>
                      <span lang="pbb" className="font-semibold text-primary">{verForma(c.forma)}</span>
                      {c.persona && <span className="text-xs text-muted-foreground">{c.persona}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
