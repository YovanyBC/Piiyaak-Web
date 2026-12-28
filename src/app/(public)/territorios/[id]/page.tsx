"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, BadgeCheck, MapPin } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"

type Detalle = {
  id: string
  nombre: string
  corto: string
  nombreNasa: string | null
  nombreOficial: string | null
  otrosNombres: string[]
  notaNombre: string | null
  municipio: string | null
  departamento: string | null
  descripcion: string | null
  nasales: { marca: string; ejemplo: string; texto: string }
  avance: { palabras: number; validadas: number; enVotacion: number; representantes: number; meta: number }
  palabras: { fichaId: string; forma: string; spanish: string; validada: boolean }[]
  talleres: { id: string; fecha: string; lugar: string | null; fichas: number; consenso: number; asistentes: number }[]
  fuentes?: { codigo: string; nombre: string; anio: number | null; autor: string | null; clase: string | null; notas: string | null; url: string | null; formas: number }[]
}

const fecha = (d: string) => new Date(d).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })

/** /territorios/[id] — Identidad del territorio, su escritura y su avance. */
export default function TerritorioPage() {
  const { id } = useParams<{ id: string }>()
  const [d, setD] = useState<Detalle | null>(null)
  const [error, setError] = useState("")
  const [filtro, setFiltro] = useState("")

  useEffect(() => {
    fetch(`/api/territorios/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("No encontramos este territorio.")
        setD(await r.json())
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  const palabras = useMemo(() => {
    if (!d) return []
    const q = filtro.trim().toLowerCase()
    return q ? d.palabras.filter((p) => p.forma.toLowerCase().includes(q) || p.spanish.toLowerCase().includes(q)) : d.palabras
  }, [d, filtro])

  if (error) return <main className="container mx-auto px-4 py-12 text-center text-muted-foreground">{error}</main>
  if (!d) return <main className="container mx-auto max-w-4xl px-4 py-8 space-y-3"><Skeleton className="h-32" /><Skeleton className="h-64" /></main>

  const a = d.avance
  const prueba = Math.min(a.validadas, a.meta)
  return (
    <main className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      <Link href="/territorios" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Territorios
      </Link>

      <header className="space-y-1">
        <h1 lang="pbb" className="text-3xl font-semibold text-primary">{d.nombreNasa || d.corto}</h1>
        {d.nombreOficial && <p className="text-lg">{d.nombreOficial}</p>}
        {(d.municipio || d.departamento) && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />{[d.municipio, d.departamento].filter(Boolean).join(", ")}
          </p>
        )}
        {d.otrosNombres.length > 0 && <p className="text-sm text-muted-foreground">También conocido como: {d.otrosNombres.join(" · ")}</p>}
        {d.notaNombre && <p className="text-sm">{d.notaNombre}</p>}
        {d.descripcion && <p className="pt-2 text-sm leading-relaxed">{d.descripcion}</p>}
      </header>

      <section className="rounded-xl border p-4 space-y-1">
        <h2 className="font-semibold">Cómo se escribe aquí</h2>
        <p className="text-sm">{d.nasales.texto}</p>
      </section>

      {d.fuentes && d.fuentes.length > 0 && (
        <section className="rounded-xl border p-4 space-y-2">
          <h2 className="font-semibold">De dónde vienen las palabras</h2>
          <ul className="space-y-2 text-sm">
            {d.fuentes.map((f) => (
              <li key={f.codigo}>
                <Link href={`/fuentes#${f.codigo}`} className="font-medium underline-offset-2 hover:underline">
                  {f.nombre}
                  {f.anio && !f.nombre.includes(String(f.anio)) ? ` (${f.anio})` : ""}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {[f.clase ? f.clase[0]!.toUpperCase() + f.clase.slice(1) : null, f.autor, f.formas ? `${f.formas} ${f.formas === 1 ? "forma" : "formas"}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {f.notas && <p className="text-xs leading-relaxed">{f.notas}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="font-semibold">Lo que se ha hecho</h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-center">
          <div><dt className="text-xs text-muted-foreground">Palabras con su escritura</dt><dd className="text-2xl font-semibold">{a.palabras}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Validadas por la comunidad</dt><dd className="text-2xl font-semibold text-emerald-700">{a.validadas}</dd></div>
          <div><dt className="text-xs text-muted-foreground">En votación</dt><dd className="text-2xl font-semibold">{a.enVotacion}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Representantes</dt><dd className="text-2xl font-semibold">{a.representantes}</dd></div>
        </dl>
        <div className="space-y-1">
          <p className="text-sm">Prueba inicial: {prueba} de {a.meta} palabras validadas</p>
          <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full bg-emerald-600" style={{ width: `${(prueba / a.meta) * 100}%` }} />
          </div>
        </div>
        {d.talleres.length > 0 && (
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Talleres</h3>
            <ul className="text-sm space-y-0.5">
              {d.talleres.map((t) => (
                <li key={t.id}>
                  {fecha(t.fecha)}{t.lugar ? ` · ${t.lugar}` : ""} — {t.fichas} fichas, {t.consenso} con consenso, {t.asistentes} asistentes
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          ¿Hablas el Nasa Yuwe de este territorio? Inicia sesión y, en cada palabra del diccionario, usa «Sugerir un cambio» →
          «Agregar cómo se escribe en otro territorio». Los representantes elegidos por la comunidad lo revisan.
        </p>
      </section>

      <section className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Palabras en la escritura de {d.nombreNasa || d.corto} ({d.palabras.length})</h2>
          <Input className="max-w-xs" placeholder="Buscar en este territorio…" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        {palabras.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {d.palabras.length === 0 ? "Todavía no hay palabras con la escritura de este territorio." : "Ninguna coincide."}
          </p>
        ) : (
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {palabras.map((p) => (
              <li key={p.fichaId}>
                <Link href={`/diccionario?palabra=${p.fichaId}`} className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted">
                  <span lang="pbb" className="font-semibold text-primary">{p.forma}</span>
                  <span className="truncate text-sm text-muted-foreground">{p.spanish}</span>
                  {p.validada && <BadgeCheck className="ml-auto h-4 w-4 shrink-0 text-emerald-700" aria-label="Validada" />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
