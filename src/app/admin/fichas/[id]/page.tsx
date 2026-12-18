"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { ArrowLeft, Trash2, Upload } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { pedir } from "@/components/revision/textos"

type Audio = { id: string; url: string | null; nota: string | null; estado: string }
type Escritura = {
  id: string
  forma: string
  territorioId: string | null
  fuenteId: string | null
  referencia: string | null
  estado: string
  principal: boolean
  audios: Audio[]
}
type Detalle = {
  id: string
  codigo: string
  spanish: string
  audioPrincipal: string | null
  escrituras: Escritura[]
  territorios: { id: string; nombre: string }[]
  fuentes: { id: string; codigo: string; corto: string }[]
}

const ESTADO: Record<string, string> = { VALIDADO: "Validada", SEGUN_FUENTE: "Sin validar", RETIRADO: "Retirada", BORRADOR: "Borrador" }

async function subirAudio(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", file)
  const r = await fetch("/api/admin/upload-audio", { method: "POST", body: fd })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d.message || "No se pudo subir el audio")
  return d.objectKey as string
}

/** /admin/fichas/[id] — escrituras por territorio, fuente, referencia y audios. */
export default function FichaAdminPage() {
  const { id } = useParams<{ id: string }>()
  const [d, setD] = useState<Detalle | null>(null)
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")
  const [nueva, setNueva] = useState({ forma: "", territorioId: "", fuenteId: "fuente-s02", referencia: "" })
  const [edit, setEdit] = useState<Record<string, Partial<Escritura>>>({})
  const [notas, setNotas] = useState<Record<string, string>>({})

  const cargar = useCallback(async () => {
    try {
      setD(await pedir<Detalle>(`/api/admin/fichas/${id}`))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id])
  useEffect(() => void cargar(), [cargar])

  async function accion(escrituraId: string, body: object, msg: string) {
    setError("")
    setAviso("")
    try {
      await pedir(`/api/admin/escrituras/${escrituraId}`, { method: "PATCH", body: JSON.stringify(body) })
      setAviso(msg)
      setEdit((x) => ({ ...x, [escrituraId]: {} }))
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function agregar() {
    setError("")
    try {
      await pedir(`/api/admin/fichas/${id}/escrituras`, { method: "POST", body: JSON.stringify(nueva) })
      setNueva({ ...nueva, forma: "", referencia: "" })
      setAviso("Forma agregada (sin validar).")
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!d) return error ? <p className="text-destructive">{error}</p> : <Skeleton className="h-64" />
  const nombreTerr = (t: string | null) => d.territorios.find((x) => x.id === t)?.nombre ?? "Sin territorio"
  return (
    <>
      <Link href="/admin/fichas" className="mb-2 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Fichas
      </Link>
      <AdminPageHeader title={`${d.spanish} · ${d.codigo}`} description="La escritura principal se cambia en el formulario de la palabra. Aquí se editan las de cada territorio y los audios de cada forma." />
      {error && <p className="mb-2 text-sm text-destructive">{error}</p>}
      {aviso && <p className="mb-2 text-sm text-emerald-700">{aviso}</p>}

      <div className="space-y-3">
        {d.escrituras.filter((e) => e.estado !== "RETIRADO").map((e) => {
          const ed = edit[e.id] ?? {}
          const v = { ...e, ...ed }
          return (
            <section key={e.id} className="rounded-lg border p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span lang="pbb" className="text-lg font-semibold text-primary">{e.forma}</span>
                <span className="text-sm text-muted-foreground">{nombreTerr(e.territorioId)}</span>
                {e.principal && <Badge>Principal</Badge>}
                <Badge variant="outline">{ESTADO[e.estado] ?? e.estado}</Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <Input lang="pbb" aria-label="Forma" value={v.forma} disabled={e.principal}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, forma: x.target.value } })} />
                <select aria-label="Territorio" className="h-9 rounded-md border bg-background px-2 text-sm" value={v.territorioId ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, territorioId: x.target.value } })}>
                  {d.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
                <select aria-label="Fuente" className="h-9 rounded-md border bg-background px-2 text-sm" value={v.fuenteId ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, fuenteId: x.target.value } })}>
                  <option value="">Sin fuente</option>
                  {d.fuentes.map((f) => <option key={f.id} value={f.id}>{f.codigo} · {f.corto}</option>)}
                </select>
                <Input aria-label="Referencia" placeholder="Cartilla, libro (pág.) o enlace" value={v.referencia ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, referencia: x.target.value } })} />
              </div>
              {e.principal && <p className="text-xs text-muted-foreground">La forma principal se cambia en Palabras → Editar.</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={Object.keys(ed).length === 0}
                  onClick={() => accion(e.id, { ...(e.principal ? {} : { forma: v.forma }), territorioId: v.territorioId, fuenteId: v.fuenteId ?? "", referencia: v.referencia ?? "" }, "Cambios guardados.")}>
                  Guardar
                </Button>
                {!e.principal && (
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => accion(e.id, { retirar: true }, "Forma retirada (queda en el historial).")}>
                    Retirar esta forma
                  </Button>
                )}
              </div>

              <div className="space-y-1 border-t pt-2">
                <p className="text-sm font-medium">Audios de esta forma</p>
                {e.principal && d.audioPrincipal && (
                  <div className="flex items-center gap-2 text-sm">
                    <audio controls src={d.audioPrincipal} className="h-8" />
                    <span className="text-xs text-muted-foreground">Audio principal (se cambia en Palabras → Editar)</span>
                  </div>
                )}
                {e.audios.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
                    {a.url && <audio controls src={a.url} className="h-8" />}
                    {a.nota && <span className="text-xs text-muted-foreground">{a.nota}</span>}
                    <Button size="sm" variant="ghost" aria-label="Quitar audio" onClick={() => accion(e.id, { quitarAudio: a.id }, "Audio quitado.")}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Input className="max-w-md" placeholder="Nota del audio (opcional): p. ej. «Pronunciado por un hablante de Kwẽe Zi'j»"
                  value={notas[e.id] ?? ""} onChange={(x) => setNotas({ ...notas, [e.id]: x.target.value })} />
                <label className="inline-flex cursor-pointer items-center gap-1 text-sm text-primary hover:underline">
                  <Upload className="h-4 w-4" /> Subir audio (MP3, WAV u OGG)
                  <input type="file" accept=".mp3,.wav,.ogg,audio/*" className="sr-only" onChange={async (x) => {
                    const file = x.target.files?.[0]
                    if (!file) return
                    try {
                      const key = await subirAudio(file)
                      await accion(e.id, { audioObjectKey: key, audioNota: notas[e.id] ?? "" }, "Audio agregado.")
                      setNotas({ ...notas, [e.id]: "" })
                    } catch (err) {
                      setError((err as Error).message)
                    }
                    x.target.value = ""
                  }} />
                </label>
              </div>
            </section>
          )
        })}

        <section className="rounded-lg border border-dashed p-3 space-y-2">
          <p className="font-medium">Agregar cómo se escribe en otro territorio</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Input lang="pbb" placeholder="Forma" value={nueva.forma} onChange={(x) => setNueva({ ...nueva, forma: x.target.value })} />
            <select aria-label="Territorio nuevo" className="h-9 rounded-md border bg-background px-2 text-sm" value={nueva.territorioId}
              onChange={(x) => setNueva({ ...nueva, territorioId: x.target.value })}>
              <option value="">Territorio…</option>
              {d.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
            <select aria-label="Fuente nueva" className="h-9 rounded-md border bg-background px-2 text-sm" value={nueva.fuenteId}
              onChange={(x) => setNueva({ ...nueva, fuenteId: x.target.value })}>
              {d.fuentes.map((f) => <option key={f.id} value={f.id}>{f.codigo} · {f.corto}</option>)}
            </select>
            <Input placeholder="Cartilla, libro (pág.) o enlace" value={nueva.referencia} onChange={(x) => setNueva({ ...nueva, referencia: x.target.value })} />
          </div>
          <Button size="sm" disabled={!nueva.forma || !nueva.territorioId} onClick={agregar}>Agregar</Button>
        </section>
      </div>
    </>
  )
}
