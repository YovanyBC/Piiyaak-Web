"use client"

import { BotonesCaja } from "@/components/admin/botones-caja"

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
import { SignificadosFicha } from "@/components/admin/significados-ficha"
import { audioSubible } from "@/lib/media/nombre-subida"

type Audio = { id: string; url: string | null; nota: string | null; estado: string }
type Escritura = {
  id: string
  forma: string
  territorioId: string | null
  fuenteId: string | null
  referencia: string | null
  aportante?: string | null
  significado?: string | null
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
  fuentes: { id: string; codigo: string; corto: string; nombre?: string; tipo?: string | null; anio?: number | null }[]
  temasFicha: string[]
  temas: { id: string; nombre: string }[]
}

/** Casillas de territorios (para agregar o copiar una forma a varios a la vez). */
function CasillasTerritorios({
  territorios,
  marcados,
  excluir = [],
  onChange,
}: {
  territorios: { id: string; nombre: string }[]
  marcados: string[]
  excluir?: (string | null)[]
  onChange: (ids: string[]) => void
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {territorios
        .filter((t) => t.id !== "nd" && !excluir.includes(t.id))
        .map((t) => (
          <label key={t.id} className="inline-flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={marcados.includes(t.id)}
              onChange={(e) => onChange(e.target.checked ? [...marcados, t.id] : marcados.filter((x) => x !== t.id))}
            />
            {t.nombre}
          </label>
        ))}
    </div>
  )
}

const ESTADO: Record<string, string> = { VALIDADO: "Validada", SEGUN_FUENTE: "Sin validar", RETIRADO: "Retirada", BORRADOR: "Borrador" }

async function subirAudio(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", await audioSubible(file))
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
  const [nueva, setNueva] = useState({ forma: "", territorioIds: [] as string[], fuenteId: "fuente-s02", referencia: "", aportante: "" })
  const [copiar, setCopiar] = useState<Record<string, string[]>>({})
  const [temasSel, setTemasSel] = useState<string[] | null>(null)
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
      setNueva({ ...nueva, forma: "", referencia: "", aportante: "", territorioIds: [] })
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
                <span className="flex items-center gap-1">
                  <Input lang="pbb" aria-label="Forma" value={v.forma} disabled={e.principal}
                    onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, forma: x.target.value } })} />
                  <BotonesCaja valor={v.forma} disabled={e.principal} onCambio={(f) => setEdit({ ...edit, [e.id]: { ...ed, forma: f } })} />
                </span>
                <select aria-label="Territorio" className="h-9 rounded-md border bg-background px-2 text-sm" value={v.territorioId ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, territorioId: x.target.value } })}>
                  {d.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
                <select aria-label="Fuente" className="h-9 rounded-md border bg-background px-2 text-sm" value={v.fuenteId ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, fuenteId: x.target.value } })}>
                  <option value="">Sin fuente · responsable PIIYAAK</option>
                  {d.fuentes.map((f) => <option key={f.id} value={f.id}>{f.codigo} · {f.tipo === "obra" ? (f.anio ? `${f.nombre} (${f.anio})` : f.nombre) : f.corto}</option>)}
                </select>
                <Input aria-label="Referencia" placeholder="Página o enlace exacto (p. ej. p. 45)" value={v.referencia ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, referencia: x.target.value } })} />
                <Input aria-label="Aportó" placeholder="Quién aportó la forma (opcional)" value={v.aportante ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, aportante: x.target.value } })} />
                <Input aria-label="Significado en este territorio" placeholder="Significado aquí, si es otro" value={v.significado ?? ""}
                  onChange={(x) => setEdit({ ...edit, [e.id]: { ...ed, significado: x.target.value } })} />
              </div>
              {e.principal && <p className="text-xs text-muted-foreground">La forma principal se cambia en Palabras → Editar.</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={Object.keys(ed).length === 0}
                  onClick={() => accion(e.id, { ...(e.principal ? {} : { forma: v.forma }), territorioId: v.territorioId, fuenteId: v.fuenteId ?? "", referencia: v.referencia ?? "", aportante: v.aportante ?? "", significado: v.significado ?? "" }, "Cambios guardados.")}>
                  Guardar
                </Button>
                {e.estado === "BORRADOR" && (
                  <Button size="sm" variant="outline" onClick={() => accion(e.id, { publicar: true }, "Forma publicada.")}>
                    Publicar esta forma
                  </Button>
                )}
                {!e.principal && (
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => accion(e.id, { retirar: true }, "Forma retirada (queda en el historial).")}>
                    Retirar esta forma
                  </Button>
                )}
              </div>

              <details className="text-sm">
                <summary className="cursor-pointer text-primary">Copiar «{e.forma}» a otros territorios</summary>
                <div className="mt-2 space-y-2">
                  <CasillasTerritorios
                    territorios={d.territorios}
                    marcados={copiar[e.id] ?? []}
                    excluir={d.escrituras.filter((x) => x.forma === e.forma && x.estado !== "RETIRADO").map((x) => x.territorioId)}
                    onChange={(ids) => setCopiar({ ...copiar, [e.id]: ids })}
                  />
                  <p className="text-xs text-muted-foreground">Se copian la escritura y los audios, no la fuente: la copia queda como «PIIYAAK (sin validar)» en esos territorios.</p>
                  <Button size="sm" variant="outline" disabled={!(copiar[e.id]?.length)}
                    onClick={() => accion(e.id, { copiarA: copiar[e.id] }, `«${e.forma}» copiada a ${copiar[e.id]?.length} territorio(s).`).then(() => setCopiar({ ...copiar, [e.id]: [] }))}>
                    Copiar
                  </Button>
                </div>
              </details>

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

        <SignificadosFicha
          fichaId={d.id}
          espanol={d.spanish}
          nasa={d.escrituras.find((e) => e.principal)?.forma ?? ""}
          onCambio={() => void cargar()}
        />

        <section className="rounded-lg border p-3 space-y-2">
          <p className="font-medium">Temas</p>
          <div className="flex max-h-56 flex-wrap gap-x-4 gap-y-1 overflow-auto">
            {d.temas.map((t) => {
              const sel = temasSel ?? d.temasFicha
              return (
                <label key={t.id} className="inline-flex items-center gap-1 text-sm">
                  <input type="checkbox" checked={sel.includes(t.id)}
                    onChange={(x) => setTemasSel(x.target.checked ? [...sel, t.id] : sel.filter((y) => y !== t.id))} />
                  {t.nombre}
                </label>
              )
            })}
          </div>
          <Button size="sm" disabled={!temasSel} onClick={async () => {
            try {
              await pedir(`/api/admin/fichas/${id}`, { method: "PATCH", body: JSON.stringify({ temas: temasSel }) })
              setTemasSel(null)
              setAviso("Temas guardados.")
              await cargar()
            } catch (x) {
              setError((x as Error).message)
            }
          }}>Guardar temas</Button>
        </section>

        <section className="rounded-lg border border-dashed p-3 space-y-2">
          <p className="font-medium">Agregar cómo se escribe en otro territorio</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <span className="flex items-center gap-1">
              <Input lang="pbb" placeholder="Forma" value={nueva.forma} onChange={(x) => setNueva({ ...nueva, forma: x.target.value })} />
              <BotonesCaja valor={nueva.forma} onCambio={(f) => setNueva({ ...nueva, forma: f })} />
            </span>
            <select aria-label="Fuente nueva" className="h-9 rounded-md border bg-background px-2 text-sm" value={nueva.fuenteId}
              onChange={(x) => setNueva({ ...nueva, fuenteId: x.target.value })}>
              <option value="">Sin fuente · responsable PIIYAAK</option>
              {d.fuentes.map((f) => <option key={f.id} value={f.id}>{f.codigo} · {f.tipo === "obra" ? (f.anio ? `${f.nombre} (${f.anio})` : f.nombre) : f.corto}</option>)}
            </select>
            <Input placeholder="Página o enlace exacto (p. ej. p. 45)" value={nueva.referencia} onChange={(x) => setNueva({ ...nueva, referencia: x.target.value })} />
            <Input placeholder="Quién aportó la forma (opcional)" value={nueva.aportante} onChange={(x) => setNueva({ ...nueva, aportante: x.target.value })} />
          </div>
          <p className="text-xs text-muted-foreground">Marca todos los territorios que la escriben así (se guarda una sola vez por territorio):</p>
          <CasillasTerritorios territorios={d.territorios} marcados={nueva.territorioIds} onChange={(ids) => setNueva({ ...nueva, territorioIds: ids })} />
          <Button size="sm" disabled={!nueva.forma || nueva.territorioIds.length === 0} onClick={agregar}>
            Agregar{nueva.territorioIds.length > 1 ? ` en ${nueva.territorioIds.length} territorios` : ""}
          </Button>
        </section>
      </div>
    </>
  )
}
