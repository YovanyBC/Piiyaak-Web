"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ChevronDown } from "lucide-react"
import { SelloFicha } from "@/components/revision/sello-ficha"
import { Button } from "@/components/ui/button"
import { useVerForma } from "@/lib/preferencias-caja"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"
import { coincidenciaDe } from "@/lib/buscar/ultima"
import { GRUPOS_TIEMPO, type Pieza } from "@/lib/gramatica/conjugador"
import type { Conjugacion, GrupoConjugacion } from "@/lib/gramatica/conjugaciones"
import type { FichaCercana, FormaPublica, PiezaExplicada } from "@/lib/gramatica/datos"
import { PiezasPalabra } from "@/components/piezas-palabra"
import { TERRITORIO_POR_DEFECTO, useMiTerritorio } from "@/lib/mi-territorio"
import { useTerritorios } from "@/lib/territorios-cliente"

const TITULO = "mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
/** Nombres cortos para los botones de tiempo. */
const NOMBRE_CORTO: Record<string, string> = {
  cumplida: "Acaba de…",
  presente: "Presente",
  proceso: "En proceso",
  posicion: "En la posición",
  costumbre: "Costumbre",
  reciente: "Pasado reciente",
  lejano: "Pasado lejano",
  pasado: "Pasado",
  negacion: "No",
  querer: "Quiere…",
  invitacion: "Invitación",
  va: "Va a…",
  futuro: "Futuro",
  orden: "Orden",
  prohibicion: "No lo hagas",
  a: "A…",
  noVisto: "Estaba (no lo vi)",
  gerundio: "…-ando",
  deber: "Debe…",
  agente: "El que…",
  noReciente: "Pasado reciente",
  noLejano: "Pasado lejano",
  noQuerer: "No quiere…",
  preguntaPresente: "¿Lo hace?",
  preguntaCumplida: "¿Lo hizo?",
  preguntaQuerer: "¿Quiere…?",
}

type Respuesta = { formas?: FormaPublica[]; conjugaciones?: GrupoConjugacion[]; territorioId?: string; piezas?: Record<string, PiezaExplicada>; agente?: FichaCercana | null; vieneDe?: FichaCercana | null; nombre?: Conjugacion[]; partes?: Pieza[] | null }

/** El botón ya dice el tiempo: «aprendió (él / ella, pasado lejano)» → «aprendió (él / ella)». */
const sinTiempo = (t: string) => t.replace(/(, )?(pasado reciente|pasado lejano|costumbre|no lo vi)\)$/, ")").replace(/ \(\)$/, "")

/** Formas registradas de la palabra (dichas por hablantes) y las conjugaciones que arman las reglas, un tiempo a la vez. */
export function FormasFicha({ fichaId }: { fichaId: string }) {
  const [formas, setFormas] = useState<FormaPublica[]>([])
  const [grupos, setGrupos] = useState<GrupoConjugacion[]>([])
  const [extra, setExtra] = useState<Pick<Respuesta, "territorioId" | "piezas" | "agente" | "vieneDe" | "nombre" | "partes">>({})
  const [abierta, setAbierta] = useState<string | null>(null)
  const [miTerritorio] = useMiTerritorio()
  const territorio = miTerritorio ?? TERRITORIO_POR_DEFECTO
  const nombreTerritorio = useTerritorios().find((t) => t.id === (extra.territorioId ?? TERRITORIO_POR_DEFECTO))?.corto ?? "Kwẽe Zi'j"
  const [todas, setTodas] = useState(false)
  const [elegido, setElegido] = useState<string | null>(null)
  const buscada = coincidenciaDe(fichaId)
  const claveBuscada = buscada && (buscada.tipo === "forma" || buscada.tipo === "conjugacion") ? claveBusqueda(buscada.texto) : null
  const verForma = useVerForma()
  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => fetch(`/api/gramatica/formas?ficha=${encodeURIComponent(fichaId)}&territorio=${encodeURIComponent(territorio)}`))
      .then((r) => (r?.ok ? r.json() : { formas: [] }))
      .then((d: Respuesta) => {
        if (!vivo) return
        setFormas(d.formas ?? [])
        setGrupos(d.conjugaciones ?? [])
        setExtra({ territorioId: d.territorioId, piezas: d.piezas, agente: d.agente, vieneDe: d.vieneDe, nombre: d.nombre, partes: d.partes })
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [fichaId, territorio])
  const conSufijos = extra.nombre ?? []
  const pariente = extra.agente ?? extra.vieneDe
  if (formas.length === 0 && grupos.length === 0 && !pariente && !conSufijos.length && !extra.partes) return null
  const esBuscada = (f: string) => claveBuscada !== null && claveBusqueda(f) === claveBuscada
  const marca = "ring-2 ring-terracota"
  const registradas = todas || formas.some((f, i) => i >= 4 && esBuscada(f.forma)) ? formas : formas.slice(0, 4)
  const delBuscado = grupos.find((g) => g.formas.some((c) => esBuscada(c.forma) || c.tambien?.some(esBuscada)))?.id
  const grupo = grupos.find((g) => g.id === (elegido ?? delBuscado)) ?? grupos[0]
  const conGrupos = GRUPOS_TIEMPO.map((m) => ({ ...m, grupos: m.tiempos.flatMap((t) => grupos.filter((g) => g.id === t)) })).filter((m) => m.grupos.length)
  const modo = conGrupos.find((m) => m.grupos.some((g) => g.id === grupo?.id))
  return (
    <section className="flex min-w-0 flex-col gap-3">
      {formas.length > 0 && (
        <div>
          <h3 className={TITULO}>Formas de la palabra</h3>
          <ul className="flex flex-col gap-1">
            {registradas.map((f) => (
              <li key={f.id} className={`-mx-1 rounded px-1 ${esBuscada(f.forma) ? marca : ""}`}>
                <span lang="pbb" className="font-semibold text-primary">
                  {verForma(f.forma)}
                </span>
                <span className="text-foreground"> — {f.significado || f.rasgos}</span>
              </li>
            ))}
          </ul>
          {formas.length > 4 && (
            <Button variant="ghost" size="sm" className="-ml-2 mt-1 h-8 gap-1 px-2 text-xs" onClick={() => setTodas((t) => !t)} aria-expanded={todas}>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${todas ? "rotate-180" : ""}`} aria-hidden />
              {todas ? "Ver menos" : `Ver todas (${formas.length})`}
            </Button>
          )}
        </div>
      )}
      {grupo && (
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-1">
            <h3 className={`${TITULO} !mb-0`}>Conjugaciones</h3>
            <SelloFicha sello={{ tipo: "SEGUN_FUENTE" }} referencia={`Armadas con las reglas de ${nombreTerritorio}`} />
          </div>
          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 border-b border-outline-variant/40" role="group" aria-label="Qué quieres decir">
            {conGrupos.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={m.id === modo?.id}
                onClick={() => setElegido(m.grupos[0]!.id)}
                className={`-mb-px min-h-9 border-b-2 text-xs font-semibold transition-colors ${m.id === modo?.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {m.nombre}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tiempo">
            {(modo?.grupos ?? grupos).map((g) => (
              <button
                key={g.id}
                type="button"
                aria-pressed={g.id === grupo.id}
                onClick={() => setElegido(g.id)}
                className={`min-h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                  g.id === grupo.id ? "border-primary bg-primary text-primary-foreground" : "border-outline-variant/60 text-foreground hover:border-primary"
                }`}
              >
                {NOMBRE_CORTO[g.id] ?? g.nombre}
              </button>
            ))}
          </div>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {grupo.formas.map((c) => {
              const id = `${grupo.id}|${c.persona}|${c.forma}`
              const forma = (
                <span lang="pbb" className="break-words font-semibold text-primary">
                  {[c.forma, ...(c.tambien ?? [])].map(verForma).join(" / ")}
                </span>
              )
              return (
                <li key={id} className={`-mx-1 min-w-0 rounded px-1 ${abierta === id ? "sm:col-span-2" : ""} ${esBuscada(c.forma) || c.tambien?.some(esBuscada) ? marca : ""}`}>
                  {c.piezas ? (
                    <button type="button" className="block w-full text-left underline-offset-4 hover:underline" aria-expanded={abierta === id} title="Ver parte por parte" onClick={() => setAbierta((x) => (x === id ? null : id))}>
                      {forma}
                    </button>
                  ) : (
                    forma
                  )}
                  <span className="block text-xs text-muted-foreground">{sinTiempo(c.significado)}</span>
                  {abierta === id && c.piezas && <PiezasPalabra piezas={c.piezas} explicadas={extra.piezas ?? {}} />}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {extra.partes && (
        <div>
          <h3 className={TITULO}>Partes de la palabra</h3>
          <PiezasPalabra piezas={extra.partes} explicadas={extra.piezas ?? {}} />
        </div>
      )}
      {conSufijos.length > 0 && (
        <div>
          <h3 className={TITULO}>Con sufijos</h3>
          <ul className="flex flex-col gap-1">
            {conSufijos.map((c) => (
              <li key={c.forma} className={`-mx-1 rounded px-1 ${esBuscada(c.forma) ? marca : ""}`}>
                <button type="button" disabled={!c.piezas} className="text-left enabled:underline-offset-4 enabled:hover:underline" aria-expanded={c.piezas ? abierta === c.forma : undefined} onClick={() => setAbierta((x) => (x === c.forma ? null : c.forma))}>
                  <span lang="pbb" className="font-semibold text-primary">
                    {verForma(c.forma)}
                  </span>
                  <span className="text-foreground"> — {c.significado}</span>
                </button>
                {abierta === c.forma && c.piezas && <PiezasPalabra piezas={c.piezas} explicadas={extra.piezas ?? {}} />}
              </li>
            ))}
          </ul>
        </div>
      )}
      {pariente && (
        <p className="text-sm">
          <span className="text-muted-foreground">{extra.agente ? "El que lo hace: " : "Viene de: "}</span>
          <Link href={`/palabra/${pariente.id}`} className="underline underline-offset-2">
            <span lang="pbb" className="font-semibold text-primary">
              {verForma(pariente.forma)}
            </span>{" "}
            — {pariente.spanish}
          </Link>
        </p>
      )}
      <a href="/gramatica/piezas" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-primary">
        Sufijos y prefijos
      </a>
    </section>
  )
}
