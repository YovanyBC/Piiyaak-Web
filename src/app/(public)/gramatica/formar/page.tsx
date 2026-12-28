"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { formarVerbo } from "@/lib/gramatica/motor"
import type { VerboPublico } from "@/lib/gramatica/datos"

type Resultado = { forma: string; morfemas: { f: string; g: string }[]; reglas: string[]; avisos: string[] }

const PERSONAS = [
  ["1s", "yo"],
  ["2s", "tú"],
  ["3s", "él / ella"],
  ["1p", "nosotros"],
  ["2p", "ustedes"],
  ["3p", "ellos / ellas"],
] as const
const TIEMPOS = [
  ["", "presente"],
  ["D1", "pasado: hace poco"],
  ["D2", "pasado: hace un tiempo"],
  ["D3", "pasado: hace mucho"],
  ["FUT", "futuro"],
] as const
const MODOS = [
  ["", "decir algo"],
  ["IMP", "dar una orden"],
  ["PROH", "prohibir (que no …)"],
  ["EXH", "invitar (vamos a …)"],
] as const
const PIEZA: Record<string, string> = {
  RAÍZ: "raíz",
  "IMP+RAÍZ": "orden + raíz",
  NEG: "negación",
  VOL: "querer",
  IMP: "orden",
  PROH: "prohibición",
  EXH: "invitación",
  FUT: "futuro",
  D1: "pasado cercano",
  D2: "pasado",
  D3: "pasado lejano",
  AOR: "sin marca de fase",
  FACT: "hacer que",
  NOM: "el que / lo que",
}
const nombrePieza = (g: string) =>
  PIEZA[g] ??
  (/^(1S|2S|3S|1P|2P|3P)/.test(g) ? `persona (${PERSONAS.find(([k]) => g.toLowerCase().startsWith(k))?.[1] ?? g})` : g)

const sel = "mt-1 block h-10 w-full rounded-md border bg-background px-2 text-sm"

/** /gramatica/formar — constructor de formas verbales (motor de gramática, Kwẽe Zi'j). */
export default function FormarPage() {
  const [verbos, setVerbos] = useState<VerboPublico[] | null>(null)
  const [verboId, setVerboId] = useState("")
  const [persona, setPersona] = useState("3s")
  const [tiempo, setTiempo] = useState("")
  const [modo, setModo] = useState("")
  const [neg, setNeg] = useState(false)
  const [querer, setQuerer] = useState(false)

  useEffect(() => {
    fetch("/api/gramatica/verbos")
      .then((r) => r.json())
      .then((d: { verbos?: VerboPublico[] }) => {
        setVerbos(d.verbos ?? [])
        setVerboId((v) => v || d.verbos?.[0]?.id || "")
      })
      .catch(() => setVerbos([]))
  }, [])

  const verbo = verbos?.find((v) => v.id === verboId)
  const res = useMemo<Resultado | null>(() => {
    if (!verbo) return null
    const o: Record<string, unknown> = { raiz: verbo.forma }
    if (modo) o.modo = modo
    else {
      o.persona = persona
      if (tiempo === "FUT") o.modo = "FUT"
      else if (tiempo) o.dist = tiempo
      if (neg) o.neg = true
      if (querer) o.vol = "VOL"
      if (verbo.claseVerbo === "DESCRIPTIVO" || querer) o.estativo = persona === "3s" || persona === "3p"
    }
    if (verbo.raizLarga) o.larga = verbo.raizLarga
    try {
      return formarVerbo(o, "wila") as Resultado
    } catch {
      return null
    }
  }, [verbo, persona, tiempo, modo, neg, querer])

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Sufijos y prefijos", href: "/gramatica/piezas" }, { label: "Formar palabras" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">Formar palabras</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Elige un verbo y lo que quieres decir: aquí se arma la palabra en Nasa Yuwe de Kwẽe Zi&apos;j, pieza por pieza. Es una ayuda para
        aprender, hecha por el equipo PIIYAAK y pendiente de revisión: si un hablante lo dice distinto, vale lo que dice el hablante.
      </p>

      {verbos === null ? (
        <p className="mt-6 text-sm text-muted-foreground">Cargando verbos…</p>
      ) : verbos.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">Pronto estarán aquí los verbos.</p>
      ) : (
        <section className="mt-6 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Verbo
            <select className={sel} value={verboId} onChange={(e) => setVerboId(e.target.value)}>
              {verbos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.spanish} — {v.forma}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Para
            <select className={sel} value={modo} onChange={(e) => setModo(e.target.value)}>
              {MODOS.map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {!modo && (
            <>
              <label className="text-sm font-medium">
                ¿Quién?
                <select className={sel} value={persona} onChange={(e) => setPersona(e.target.value)}>
                  {PERSONAS.map(([k, n]) => (
                    <option key={k} value={k}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                ¿Cuándo?
                <select className={sel} value={tiempo} onChange={(e) => setTiempo(e.target.value)}>
                  {TIEMPOS.map(([k, n]) => (
                    <option key={k} value={k}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={neg} onChange={(e) => setNeg(e.target.checked)} /> Negación (no)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={querer} onChange={(e) => setQuerer(e.target.checked)} /> Querer (-wẽ)
              </label>
            </>
          )}
        </section>
      )}

      {res && (
        <section className="mt-6 rounded-2xl bg-secondary-container/60 p-5" aria-live="polite">
          <p lang="pbb" className="text-4xl font-extrabold text-primary">
            {res.forma}
          </p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {res.morfemas
              .filter((m) => m.f && m.f !== "ø")
              .map((m, i) => (
                <li key={i} className="rounded-lg bg-background px-2.5 py-1.5 text-center">
                  <span lang="pbb" className="block font-mono font-semibold">
                    {m.f}
                  </span>
                  <span className="block text-2xs text-muted-foreground">{nombrePieza(m.g)}</span>
                </li>
              ))}
          </ol>
          {res.reglas.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {res.reglas.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
          {res.avisos.length > 0 && <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">{res.avisos.join(" ")}</p>}
          {verbo && (
            <p className="mt-3 text-xs">
              <Link href={`/palabra/${verbo.id}`} className="underline underline-offset-2">
                Ver la ficha de {verbo.forma}
              </Link>{" "}
              · <Link href="/gramatica/piezas" className="underline underline-offset-2">Sufijos y prefijos</Link>
            </p>
          )}
        </section>
      )}
    </main>
  )
}
