"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { AudioPlayer } from "@/components/audio-player"
import { AbrirEncuentro } from "@/components/encuentro/abrir-encuentro"
import { ESTADO, fecha, pedir } from "@/components/revision/textos"

type Item = {
  fichaId: string
  orden: number
  nasaYuwe: string
  spanish: string
  categoria: string | null
  escrituras: { forma: string; territorio: string | null }[]
  formaTerritorio: string | null
  notaCultural: string | null
  audioUrl: string | null
  illustrationUrl: string | null
  notasHistoria: string | null
  escrituraPropuesta: string | null
  preguntasAbiertas: string | null
  motivo: string | null
  resultado: "CONSENSO" | "SIN_CONSENSO" | "APLAZADA" | null
  retomarConFichaId: string | null
  sugerenciaId: string | null
  sugerenciaEstado: string | null
}
type Taller = {
  id: string
  territorioId: string
  territorio: { corto: string; nombre: string } | null
  fecha: string
  lugar: string | null
  acta: string | null
  titulo: string | null
  abierto: boolean
  puedoEditar: boolean
  soyRepresentante: boolean
  asistentes: { personaId: string; nombre: string; papel: string }[]
  agenda: Item[]
}
type Caso = { clave: string; titulo: string; detalle: string; fichas: { id: string; nasaYuwe: string; spanish: string }[] }

const PAPELES = ["dinamizador", "hablante mayor", "representante", "comunero", "otro"]
const RESULTADO = {
  CONSENSO: { texto: "Consenso", clase: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  SIN_CONSENSO: { texto: "Sin consenso", clase: "bg-rose-100 text-rose-800 border-rose-200" },
  APLAZADA: { texto: "Aplazada", clase: "bg-amber-100 text-amber-800 border-amber-200" },
} as const

/** Las notas de historia y de pronunciación se guardan juntas en `notasHistoria` (JSON). */
function leerNotas(s: string | null): { historia: string; pronunciacion: string } {
  if (!s) return { historia: "", pronunciacion: "" }
  try {
    const o = JSON.parse(s) as { historia?: string; pronunciacion?: string }
    if (o && typeof o === "object") return { historia: o.historia ?? "", pronunciacion: o.pronunciacion ?? "" }
  } catch {
    // texto suelto
  }
  return { historia: s, pronunciacion: "" }
}

/**
 * /revision/talleres/[id] — Modo taller: asistentes, agenda y la ficha en
 * pantalla, paso a paso (historia y origen → pronunciación → escritura).
 */
export default function TallerPage() {
  const { id } = useParams<{ id: string }>()
  const [t, setT] = useState<Taller | null>(null)
  const [i, setI] = useState(0)
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")
  const [form, setForm] = useState({ historia: "", pronunciacion: "", escritura: "", preguntas: "", motivo: "", retomar: "" })
  const [asis, setAsis] = useState({ nombre: "", papel: "hablante mayor" })
  const [busca, setBusca] = useState("")
  const [hallados, setHallados] = useState<{ id: string; nasaYuwe: string; spanish: string }[]>([])
  const [casos, setCasos] = useState<Caso[] | null>(null)
  const [acta, setActa] = useState<string | null>(null)
  const [borrar, setBorrar] = useState(false)

  const cargar = useCallback(async () => {
    try {
      setT(await pedir<Taller>(`/api/revision/talleres/${id}`))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id])
  useEffect(() => void cargar(), [cargar])

  const it = t?.agenda[i]
  useEffect(() => {
    if (!it) return
    const n = leerNotas(it.notasHistoria)
    setForm({
      historia: n.historia,
      pronunciacion: n.pronunciacion,
      escritura: it.escrituraPropuesta ?? it.formaTerritorio ?? "",
      preguntas: it.preguntasAbiertas ?? "",
      motivo: it.motivo ?? "",
      retomar: it.retomarConFichaId ?? "",
    })
    setAviso("")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it?.fichaId])

  useEffect(() => {
    if (busca.trim().length < 2) return setHallados([])
    const h = setTimeout(() => {
      pedir<{ fichas: typeof hallados }>(`/api/revision/fichas?q=${encodeURIComponent(busca.trim())}`).then((r) => setHallados(r.fichas)).catch(() => {})
    }, 300)
    return () => clearTimeout(h)
  }, [busca])

  const enAgenda = useMemo(() => new Set(t?.agenda.map((a) => a.fichaId)), [t])

  async function patch(body: object) {
    setError("")
    try {
      await pedir(`/api/revision/talleres/${id}`, { method: "PATCH", body: JSON.stringify(body) })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function guardar(resultado?: Item["resultado"]) {
    if (!it) return
    setError("")
    try {
      const r = await pedir<{ sugerenciaId: string | null }>(`/api/revision/talleres/${id}/fichas/${it.fichaId}`, {
        method: "PATCH",
        body: JSON.stringify({
          notasHistoria: JSON.stringify({ historia: form.historia, pronunciacion: form.pronunciacion }),
          escrituraPropuesta: form.escritura,
          preguntasAbiertas: form.preguntas,
          motivo: form.motivo,
          retomarConFichaId: form.retomar || null,
          ...(resultado !== undefined ? { resultado } : {}),
        }),
      })
      setAviso(
        resultado === "CONSENSO"
          ? r.sugerenciaId
            ? "Consenso guardado. Ahora los representantes deben confirmarlo con su voto."
            : "Consenso guardado."
          : resultado
            ? "Resultado guardado. La ficha queda para retomarla después."
            : "Notas guardadas."
      )
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function generarActa() {
    if (!t) return
    const lineas = [
      `Taller de ${t.territorio?.nombre ?? ""} — ${fecha(t.fecha)}${t.lugar ? `, ${t.lugar}` : ""}`,
      "",
      `Asistentes (${t.asistentes.length}): ${t.asistentes.map((a) => `${a.nombre} (${a.papel})`).join(", ") || "—"}`,
      "",
      ...t.agenda.map((a) => {
        const n = leerNotas(a.notasHistoria)
        const r = a.resultado ? RESULTADO[a.resultado].texto : "No se trató"
        return [
          `• ${a.nasaYuwe} — ${a.spanish}: ${r}${a.escrituraPropuesta && a.resultado === "CONSENSO" ? `. Escritura acordada: ${a.escrituraPropuesta}` : ""}`,
          n.historia && `  Historia y origen: ${n.historia}`,
          n.pronunciacion && `  Pronunciación: ${n.pronunciacion}`,
          a.motivo && a.resultado !== "CONSENSO" && `  Motivo: ${a.motivo}`,
          a.preguntasAbiertas && `  Preguntas abiertas: ${a.preguntasAbiertas}`,
        ]
          .filter(Boolean)
          .join("\n")
      }),
    ]
    setActa(lineas.join("\n"))
  }

  if (!t)
    return <main className="container mx-auto max-w-4xl px-4 py-6">{error ? <p className="text-destructive">{error}</p> : <Skeleton className="h-64" />}</main>

  const editable = t.puedoEditar
  return (
    <main className="container mx-auto max-w-5xl px-4 py-6 space-y-5">
      <Link href="/revision/talleres" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Talleres
      </Link>
      <header>
        <h1 className="text-2xl font-semibold">{t.titulo ?? `Taller de ${t.territorio?.nombre ?? ""}`}</h1>
        <p className="text-xs text-muted-foreground">
          <Link className="underline" href={`/territorios/${t.territorioId}`}>Ver el territorio y su avance</Link>
        </p>
        {editable && (
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-muted-foreground">Editar o eliminar el taller</summary>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <Input type="date" aria-label="Fecha" defaultValue={String(t.fecha).slice(0, 10)} id="taller-fecha" className="w-40" />
              <Input aria-label="Lugar" defaultValue={t.lugar ?? ""} id="taller-lugar" className="w-56" placeholder="Lugar" />
              <Button size="sm" variant="outline" onClick={() => void patch({
                fecha: (document.getElementById("taller-fecha") as HTMLInputElement).value,
                lugar: (document.getElementById("taller-lugar") as HTMLInputElement).value,
              })}>Guardar</Button>
              {borrar ? (
                <span className="flex items-center gap-2">
                  <span className="text-destructive">¿Eliminar este taller? Las propuestas que salieron de él siguen en la bandeja.</span>
                  <Button size="sm" variant="destructive" onClick={async () => {
                    try {
                      await pedir(`/api/revision/talleres/${id}`, { method: "DELETE" })
                      window.location.assign("/revision/talleres")
                    } catch (e) {
                      setError((e as Error).message)
                    }
                  }}>Sí, eliminar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setBorrar(false)}>No</Button>
                </span>
              ) : (
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setBorrar(true)}>Eliminar taller</Button>
              )}
            </div>
          </details>
        )}
        <p className="text-sm text-muted-foreground">{fecha(t.fecha)}{t.lugar ? ` · ${t.lugar}` : ""}</p>
      </header>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {editable && <AbrirEncuentro id={t.id} abierto={t.abierto} titulo={t.titulo} alCambiar={cargar} />}

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        {/* Ficha en pantalla */}
        <section className="space-y-4">
          {!it ? (
            <p className="rounded-lg border p-6 text-center text-muted-foreground">Agrega fichas a la agenda para empezar.</p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft className="h-4 w-4" />Anterior</Button>
                <span className="text-sm text-muted-foreground">Ficha {i + 1} de {t.agenda.length}</span>
                <Button size="sm" variant="ghost" disabled={i >= t.agenda.length - 1} onClick={() => setI(i + 1)}>Siguiente<ChevronRight className="h-4 w-4" /></Button>
              </div>

              <div className="flex gap-4 rounded-lg border p-4">
                {it.illustrationUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.illustrationUrl} alt="" className="h-32 w-32 rounded-md object-cover shrink-0" />
                )}
                <div className="min-w-0 space-y-1">
                  <p lang="pbb" className="text-3xl font-bold text-primary">{it.nasaYuwe}</p>
                  <p className="text-lg text-muted-foreground">{it.spanish}</p>
                  <div className="flex flex-wrap gap-1">
                    {it.categoria && <Badge variant="outline">{it.categoria}</Badge>}
                    {it.resultado && <Badge variant="outline" className={RESULTADO[it.resultado].clase}>{RESULTADO[it.resultado].texto}</Badge>}
                    {it.sugerenciaEstado && <Badge variant="secondary">{ESTADO[it.sugerenciaEstado] ?? it.sugerenciaEstado}</Badge>}
                  </div>
                  {it.escrituras.length > 1 && (
                    <p className="text-sm">Otras escrituras: {it.escrituras.slice(1).map((e) => `${e.forma}${e.territorio ? ` (${e.territorio})` : ""}`).join(", ")}</p>
                  )}
                </div>
              </div>

              <ol className="space-y-3">
                <li className="rounded-lg border p-3 space-y-2">
                  <h2 className="font-semibold">1. Historia, origen y etimología</h2>
                  {it.notaCultural && <p className="text-sm text-muted-foreground">Nota actual: {it.notaCultural}</p>}
                  <Textarea rows={3} disabled={!editable} placeholder="¿Qué contaron los mayores? ¿De dónde viene la palabra? ¿Quién lo contó?"
                    value={form.historia} onChange={(e) => setForm({ ...form, historia: e.target.value })} />
                </li>
                <li className="rounded-lg border p-3 space-y-2">
                  <h2 className="font-semibold">2. Pronunciación</h2>
                  {it.audioUrl ? <AudioPlayer src={it.audioUrl} wordLabel={it.nasaYuwe} /> : <p className="text-sm text-muted-foreground">Esta ficha aún no tiene audio.</p>}
                  <Textarea rows={2} disabled={!editable} placeholder="¿Cómo se pronuncia en el territorio? ¿Hay diferencias?"
                    value={form.pronunciacion} onChange={(e) => setForm({ ...form, pronunciacion: e.target.value })} />
                </li>
                <li className="rounded-lg border p-3 space-y-2">
                  <h2 className="font-semibold">3. Escritura</h2>
                  <Input lang="pbb" disabled={!editable || !!it.sugerenciaId} aria-label="Escritura acordada" className="text-lg"
                    value={form.escritura} onChange={(e) => setForm({ ...form, escritura: e.target.value })} />
                  <p className="text-xs text-muted-foreground">
                    {it.formaTerritorio
                      ? `Hoy en ${t.territorio?.corto ?? "este territorio"} se escribe «${it.formaTerritorio}». Si queda igual, el consenso la confirma.`
                      : `Esta ficha aún no tiene escritura de ${t.territorio?.corto ?? "este territorio"}: lo que acuerden se agrega como su forma, sin cambiar la de otros territorios. Como referencia: ${it.nasaYuwe}${it.escrituras[0]?.territorio ? ` (${it.escrituras[0].territorio})` : ""}.`}
                  </p>
                  <Textarea rows={2} disabled={!editable} placeholder="Preguntas que quedan abiertas (opcional)"
                    value={form.preguntas} onChange={(e) => setForm({ ...form, preguntas: e.target.value })} />
                </li>
              </ol>

              {editable && (
                <div className="rounded-lg border p-3 space-y-2">
                  <h2 className="font-semibold">Resultado</h2>
                  <Textarea rows={2} placeholder="Si no hubo consenso o se aplaza: ¿por qué? (obligatorio en esos casos)"
                    value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} />
                  <select aria-label="Retomar con otra ficha" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={form.retomar}
                    onChange={(e) => setForm({ ...form, retomar: e.target.value })}>
                    <option value="">Se resuelve sola (no depende de otra palabra)</option>
                    {t.agenda.filter((a) => a.fichaId !== it.fichaId).map((a) => (
                      <option key={a.fichaId} value={a.fichaId}>Se resuelve al discutir «{a.nasaYuwe}» ({a.spanish})</option>
                    ))}
                  </select>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="bg-emerald-700 hover:bg-emerald-800" onClick={() => guardar("CONSENSO")}>Hubo consenso</Button>
                    <Button size="sm" variant="outline" onClick={() => guardar("SIN_CONSENSO")}>Sin consenso</Button>
                    <Button size="sm" variant="outline" onClick={() => guardar("APLAZADA")}>Aplazar</Button>
                    <Button size="sm" variant="ghost" onClick={() => guardar()}>Solo guardar notas</Button>
                  </div>
                </div>
              )}
              {aviso && <p className="text-sm text-emerald-700">{aviso}</p>}
              {it.sugerenciaId && (
                <p className="text-sm">
                  <Link className="underline font-medium" href={`/revision/${it.sugerenciaId}?taller=${t.id}`}>
                    {t.soyRepresentante ? "Votar la confirmación" : "Ver la votación"}
                  </Link>{" "}
                  — los representantes confirman lo acordado; se publica con el 75 % de los votos.
                </p>
              )}
            </>
          )}
        </section>

        {/* Panel lateral */}
        <aside className="space-y-4">
          <section className="rounded-lg border p-3 space-y-2">
            <h2 className="font-semibold">Agenda ({t.agenda.length})</h2>
            <ol className="space-y-1 text-sm">
              {t.agenda.map((a, k) => (
                <li key={a.fichaId}>
                  <button className={`w-full text-left rounded px-1 ${k === i ? "bg-muted font-medium" : "hover:bg-muted/50"}`} onClick={() => setI(k)}>
                    {k + 1}. {a.nasaYuwe} <span className="text-muted-foreground">— {a.spanish}</span>
                    {a.resultado && <span className={`ml-1 rounded border px-1 text-xs ${RESULTADO[a.resultado].clase}`}>{RESULTADO[a.resultado].texto}</span>}
                  </button>
                </li>
              ))}
            </ol>
            {editable && (
              <div className="space-y-1">
                <Input placeholder="Buscar ficha para agregar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
                {hallados.filter((h) => !enAgenda.has(h.id)).map((h) => (
                  <button key={h.id} className="flex w-full items-center gap-1 rounded px-1 text-left text-sm hover:bg-muted"
                    onClick={() => { void patch({ fichaIds: [h.id] }); setBusca("") }}>
                    <Plus className="h-3 w-3" />{h.nasaYuwe} — {h.spanish}
                  </button>
                ))}
                <Button size="sm" variant="outline" className="w-full" onClick={() => void patch({ sugeridas: 10 })}>
                  Agregar 10 palabras para empezar
                </Button>
                <Button size="sm" variant="ghost" className="w-full" onClick={() =>
                  pedir<{ casos: Caso[] }>("/api/revision/casos").then((r) => setCasos(r.casos)).catch((e: Error) => setError(e.message))}>
                  Ver casos por revisar
                </Button>
                {casos && (
                  <ul className="max-h-64 overflow-auto space-y-1 text-sm">
                    {casos.filter((c) => c.fichas.some((f) => !enAgenda.has(f.id))).map((c) => (
                      <li key={c.clave}>
                        <button className="w-full rounded px-1 text-left hover:bg-muted" onClick={() => void patch({ fichaIds: c.fichas.map((f) => f.id) })}>
                          <Plus className="mr-1 inline h-3 w-3" />
                          <span className="font-medium">{c.titulo}:</span> {c.fichas.map((f) => f.nasaYuwe).join(" / ")}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          <section className="rounded-lg border p-3 space-y-2">
            <h2 className="font-semibold">Asistentes ({t.asistentes.length})</h2>
            <ul className="space-y-1 text-sm">
              {t.asistentes.map((a) => (
                <li key={a.personaId} className="flex items-center justify-between gap-1">
                  <span>{a.nombre} <span className="text-muted-foreground">· {a.papel}</span></span>
                  {editable && (
                    <button aria-label={`Quitar a ${a.nombre}`} onClick={() => void patch({ quitarAsistente: a.personaId })}>
                      <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {editable && (
              <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); void patch({ asistente: asis }); setAsis({ ...asis, nombre: "" }) }}>
                <Input placeholder="Nombre" value={asis.nombre} onChange={(e) => setAsis({ ...asis, nombre: e.target.value })} />
                <div className="flex gap-1">
                  <select aria-label="Papel" className="h-9 flex-1 rounded-md border bg-background px-2 text-sm" value={asis.papel}
                    onChange={(e) => setAsis({ ...asis, papel: e.target.value })}>
                    {PAPELES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <Button size="sm" type="submit">Agregar</Button>
                </div>
              </form>
            )}
          </section>

          <section className="rounded-lg border p-3 space-y-2">
            <h2 className="font-semibold">Acta</h2>
            {acta === null ? (
              <>
                {t.acta && <pre className="whitespace-pre-wrap text-xs">{t.acta}</pre>}
                {editable && <Button size="sm" variant="outline" onClick={generarActa}>{t.acta ? "Rehacer el acta" : "Preparar el acta"}</Button>}
              </>
            ) : (
              <>
                <Textarea rows={10} className="text-xs" value={acta} onChange={(e) => setActa(e.target.value)} />
                <div className="flex gap-1">
                  <Button size="sm" onClick={() => { void patch({ acta }); setActa(null) }}>Guardar acta</Button>
                  <Button size="sm" variant="ghost" onClick={() => setActa(null)}>Cancelar</Button>
                </div>
              </>
            )}
          </section>
        </aside>
      </div>
    </main>
  )
}
