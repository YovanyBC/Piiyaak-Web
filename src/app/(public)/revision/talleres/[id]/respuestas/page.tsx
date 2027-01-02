"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { pedir } from "@/components/revision/textos"
import type { Aporte, EstadoFicha } from "@/lib/fichas/aportes"

type Conteo = { bien: number; cambiar: number }
type Ficha = {
  id: string
  nasa: string
  espanol: string
  dibujoUrl: string | null
  contexto: string | null
  resumenContexto: string | null
  estado: EstadoFicha
  dibujo: Conteo
  nasaVotos: Conteo
  espanolVotos: Conteo
  omitidas: number
  aportes: (Aporte & { id: string; persona: string })[]
}
type Datos = { id: string; titulo: string | null; abierto: boolean; participantes: number; fichas: Ficha[] }

const ESTADOS: { id: EstadoFicha; texto: string; clase: string }[] = [
  { id: "CON_COMENTARIOS", texto: "Por ajustar", clase: "bg-amber-100 text-amber-900" },
  { id: "SIN_REVISAR", texto: "Sin revisar", clase: "bg-muted text-foreground" },
  { id: "ACEPTADA", texto: "Aceptadas", clase: "bg-emerald-100 text-emerald-900" },
]

/** /revision/talleres/[id]/respuestas — Lo que respondieron, para ajustar y preparar el siguiente encuentro. */
export default function RespuestasPage() {
  const { id } = useParams<{ id: string }>()
  const [d, setD] = useState<Datos | null>(null)
  const [filtro, setFiltro] = useState<EstadoFicha>("CON_COMENTARIOS")
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")
  const [fecha, setFecha] = useState("")

  const cargar = useCallback(
    () => pedir<Datos>(`/api/revision/talleres/${id}/respuestas`).then((r) => { setD(r); setError("") }).catch((e: Error) => setError(e.message)),
    [id]
  )
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function hacer(f: () => Promise<unknown>, listo: string) {
    setError("")
    setAviso("")
    try {
      await f()
      setAviso(listo)
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!d) return <main className="container mx-auto max-w-4xl px-4 py-6">{error ? <p role="alert" className="text-destructive">{error}</p> : <Skeleton className="h-64" />}</main>
  const lista = d.fichas.filter((f) => f.estado === filtro)
  const pendientes = d.fichas.filter((f) => f.estado !== "ACEPTADA").length

  return (
    <main className="container mx-auto max-w-4xl space-y-5 px-4 py-6">
      <Link href={`/revision/talleres/${id}`} className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Volver al taller
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{d.titulo ?? "Respuestas del encuentro"}</h1>
          <p className="text-sm text-muted-foreground">{`${d.participantes} ${d.participantes === 1 ? "persona respondió" : "personas respondieron"}`}</p>
        </div>
        <Button variant="outline" onClick={() => void cargar()}>Actualizar</Button>
      </header>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Estado">
        {ESTADOS.map((e) => (
          <button key={e.id} type="button" aria-pressed={filtro === e.id} onClick={() => setFiltro(e.id)}
            className={`min-h-11 rounded-full border-2 px-4 text-sm font-semibold ${e.clase} ${filtro === e.id ? "border-primary" : "border-transparent"}`}>
            {`${e.texto} (${d.fichas.filter((f) => f.estado === e.id).length})`}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {aviso && <p role="status" className="text-sm text-secondary">{aviso}</p>}
      {lista.length === 0 && <p className="py-6 text-center text-muted-foreground">No hay palabras aquí.</p>}
      <ul className="space-y-4">
        {lista.map((f) => (
          <FichaRespuestas key={f.id} f={f} taller={id} hacer={hacer} />
        ))}
      </ul>
      {pendientes > 0 && (
        <form className="flex flex-wrap items-end gap-3 rounded-2xl border p-4" onSubmit={(e) => {
          e.preventDefault()
          void hacer(async () => {
            const r = await pedir<{ id: string }>(`/api/revision/talleres/${id}/respuestas`, { method: "POST", body: JSON.stringify({ fecha }) })
            window.location.assign(`/revision/talleres/${r.id}`)
          }, "")
        }}>
          <label className="text-sm font-medium">
            {`Siguiente encuentro con las ${pendientes} pendientes`}
            <Input type="date" required className="mt-1 w-44" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <Button type="submit">Crear</Button>
        </form>
      )}
    </main>
  )
}

const Votos = ({ nombre, v }: { nombre: string; v: Conteo }) => (
  <span className="rounded-full bg-muted px-3 py-1 text-xs">{`${nombre}: ${v.bien} bien, ${v.cambiar} por cambiar`}</span>
)

function FichaRespuestas({ f, taller, hacer }: { f: Ficha; taller: string; hacer: (x: () => Promise<unknown>, listo: string) => Promise<void> }) {
  const [resumen, setResumen] = useState(f.resumenContexto ?? "")
  const guardar = () => pedir(`/api/revision/talleres/${taller}/respuestas`, { method: "PATCH", body: JSON.stringify({ fichaId: f.id, resumenContexto: resumen }) })
  const saberes = f.aportes.filter((a) => a.contexto)
  const cambios = f.aportes.flatMap((a) =>
    [
      a.dibujo === "CAMBIAR" || a.comentarioDibujo ? { parte: "Dibujo", texto: a.comentarioDibujo ?? "Pide cambiarlo" } : null,
      a.nasa === "CAMBIAR" || a.comentarioNasa ? { parte: "Nasa Yuwe", forma: a.formaSugerida, texto: a.comentarioNasa ?? (a.formaSugerida ? "" : "Pide cambiarla") } : null,
      a.espanol === "CAMBIAR" || a.comentarioEspanol ? { parte: "Español", forma: a.espanolSugerido, texto: a.comentarioEspanol ?? (a.espanolSugerido ? "" : "Pide cambiarlo") } : null,
    ]
      .filter((x) => x !== null)
      .map((x) => ({ ...x, persona: a.persona, clave: `${a.id}-${x.parte}` }))
  )
  return (
    <li className="rounded-2xl border p-4">
      <div className="flex gap-4">
        {f.dibujoUrl && <img src={f.dibujoUrl} alt="" className="h-20 w-20 shrink-0 rounded-xl bg-crema object-contain" />}
        <div className="min-w-0 space-y-2">
          <p>
            <Link href={`/palabra/${f.id}`} target="_blank" lang="pbb" className="text-2xl font-bold text-primary underline-offset-2 hover:underline">{f.nasa}</Link>
            <span className="ml-2 text-lg">{f.espanol}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {f.dibujoUrl && <Votos nombre="Dibujo" v={f.dibujo} />}
            <Votos nombre="Nasa Yuwe" v={f.nasaVotos} />
            <Votos nombre="Español" v={f.espanolVotos} />
            {f.omitidas > 0 && <span className="rounded-full bg-muted px-3 py-1 text-xs">{`${f.omitidas} la omitieron`}</span>}
          </div>
        </div>
      </div>
      {cambios.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-l-4 border-amarillo-tierra pl-3 text-sm">
          {cambios.map((c) => (
            <li key={c.clave}>
              <span className="font-semibold">{`${c.parte}: `}</span>
              {"forma" in c && c.forma && <b lang={c.parte === "Nasa Yuwe" ? "pbb" : "es"}>{`${c.forma} `}</b>}
              {c.texto}
              <span className="text-muted-foreground">{` — ${c.persona}`}</span>
            </li>
          ))}
        </ul>
      )}
      {(saberes.length > 0 || f.contexto || f.resumenContexto) && (
        <div className="mt-3 space-y-2 text-sm">
          <h3 className="font-semibold">Lo que saben de la palabra</h3>
          {saberes.map((a) => (
            <p key={a.id}>{a.contexto}<span className="text-muted-foreground">{` — ${a.persona}`}</span></p>
          ))}
          {f.contexto && <p className="text-muted-foreground">{`La ficha dice hoy: ${f.contexto}`}</p>}
          <Textarea rows={3} aria-label={`Resumen de contexto de ${f.nasa}`} placeholder="Resumen para la ficha" value={resumen} onChange={(e) => setResumen(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void hacer(guardar, "Resumen guardado.")}>Guardar borrador</Button>
            <Button size="sm" disabled={!resumen.trim()} onClick={() => void hacer(async () => {
              await guardar()
              await pedir(`/api/admin/words/${f.id}`, { method: "PUT", body: JSON.stringify({ culturalContext: resumen.trim() }) })
            }, `El contexto quedó en la ficha de ${f.nasa}.`)}>Poner en la ficha</Button>
          </div>
        </div>
      )}
    </li>
  )
}
