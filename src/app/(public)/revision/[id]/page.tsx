"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { ArrowLeft, Check, History, MessageSquareWarning, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { AudioPlayer } from "@/components/audio-player"
import { BarraVotos } from "@/components/revision/barra-votos"
import { DECISION, ESTADO, describe, fecha, pedir, type Contenido } from "@/components/revision/textos"

type Detalle = {
  sugerencia: {
    id: string
    tipo: string
    elemento: string
    elementoId: string | null
    estado: string
    version: number
    contenido: Contenido
    creadoEn: string
    autor: string
    esMia: boolean
    territorio: { corto: string; nombre: string } | null
  }
  votacion: { aFavor: number; emitidos: number; porcentajeAFavor: number; faltanVotos: number; aprobada: boolean }
  regla: { porcentaje: number; minimo: number }
  puedoVotar: boolean
  votos: { quien: string; esMio: boolean; decision: string; comentario: string | null; vigente: boolean; creadoEn: string }[]
  ficha: {
    id: string
    codigo: string
    estado: string
    categoria: string | null
    notaCultural: string | null
    glosas: { id: string; texto: string; principal: boolean }[]
    escrituras: { id: string; forma: string; territorio: string | null; alfabeto: string; principal: boolean; estado: string }[]
    illustrationUrl: string | null
    audioUrl: string | null
  } | null
  versiones: { numero: number; creadoEn: string; datos: Contenido; sugerenciaId: string | null }[]
  otras: { id: string; tipo: string; estado: string; contenido: Contenido; creadoEn: string }[]
}

const CAMBIO: Record<string, string> = {
  migracion: "Pasó del diccionario anterior",
  clasificacion: "Clasificación",
  sugerencia: "Cambio aprobado por votación",
  creacion: "Ficha creada por votación",
  retiro: "Retirada por votación",
}

function resumenVersion(d: Contenido) {
  const tipo = String(d.cambio ?? (d.motivo ? "clasificacion" : "migracion"))
  if (d.campo) return `${CAMBIO[tipo] ?? tipo}: ${String(d.antes ?? "(vacío)")} → ${String(d.despues ?? "(vacío)")}`
  if (Array.isArray(d.motivo)) return `${CAMBIO.clasificacion}: ${(d.motivo as string[]).join(", ")}`
  if (d.motivo) return `${CAMBIO[tipo] ?? tipo}: ${String(d.motivo)}`
  return CAMBIO[tipo] ?? tipo
}

/**
 * /revision/[id] — Detalle de una propuesta: la ficha tal como está, lo que
 * se propone, los votos y el historial de versiones. Los representantes
 * votan aquí; el autor puede corregir o retirar su propuesta.
 */
export default function DetalleRevisionPage() {
  const { id } = useParams<{ id: string }>()
  const { status } = useSession()
  const [d, setD] = useState<Detalle | null>(null)
  const [error, setError] = useState("")
  const [aviso, setAviso] = useState("")
  const [comentario, setComentario] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [corrigiendo, setCorrigiendo] = useState(false)
  const [nuevoValor, setNuevoValor] = useState("")

  const cargar = useCallback(async () => {
    try {
      setD(await pedir<Detalle>(`/api/revision/sugerencias/${id}`))
    } catch (e) {
      setError((e as Error).message)
    }
  }, [id])

  useEffect(() => {
    if (status === "authenticated") void cargar()
  }, [status, cargar])

  async function votar(decision: "APROBAR" | "PEDIR_CAMBIOS" | "RECHAZAR") {
    setEnviando(true)
    setError("")
    try {
      const r = await pedir<{ aplicada: boolean; faltanVotos: number }>(`/api/revision/sugerencias/${id}/votos`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          comentario,
          // Si se vota desde un taller, el voto queda asociado a ese taller.
          tallerId: new URLSearchParams(window.location.search).get("taller") || undefined,
        }),
      })
      setAviso(r.aplicada ? "Tu voto completó la aprobación: el cambio ya está publicado." : "Tu voto quedó registrado. Puedes cambiarlo mientras siga en votación.")
      setComentario("")
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  async function proponerVolver(valor: unknown, campo: string) {
    if (!d?.sugerencia.elementoId || !d.ficha) return
    const elemento = campo === "forma" ? "ESCRITURA" : campo === "texto" ? "GLOSA" : "FICHA"
    const elementoId =
      elemento === "ESCRITURA" ? d.ficha.escrituras.find((e) => e.principal)?.id : elemento === "GLOSA" ? d.ficha.glosas.find((g) => g.principal)?.id : d.ficha.id
    if (!elementoId) return
    try {
      const r = await pedir<{ id: string }>("/api/revision/sugerencias", {
        method: "POST",
        body: JSON.stringify({ tipo: "CAMBIAR", elemento, elementoId, campo, valor, comentario: "Propongo volver a una versión anterior" }),
      })
      window.location.href = `/revision/${r.id}`
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function guardarCorreccion() {
    const c = d!.sugerencia.contenido
    const campo = d!.sugerencia.tipo === "RETIRAR" ? "motivo" : d!.sugerencia.tipo === "CREAR" ? "nasaYuwe" : "valor"
    try {
      await pedir(`/api/revision/sugerencias/${id}`, { method: "PATCH", body: JSON.stringify({ [campo]: nuevoValor || c[campo] }) })
      setCorrigiendo(false)
      setAviso("Corregiste tu propuesta. Los votos anteriores ya no cuentan: hay que votar de nuevo.")
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function retirarPropuesta() {
    try {
      await pedir(`/api/revision/sugerencias/${id}`, { method: "DELETE" })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (status === "unauthenticated")
    return <main className="container mx-auto px-4 py-12 text-center text-muted-foreground">Inicia sesión para ver esta propuesta.</main>
  if (!d)
    return (
      <main className="container mx-auto max-w-3xl px-4 py-6 space-y-3">
        {error ? <p className="text-destructive">{error}</p> : <><Skeleton className="h-32" /><Skeleton className="h-48" /></>}
      </main>
    )

  const s = d.sugerencia
  const desc = describe(s.tipo, s.contenido)
  const abierta = s.estado === "ABIERTA"
  const miVoto = d.votos.find((v) => v.esMio && v.vigente)?.decision
  const principal = d.ficha?.escrituras.find((e) => e.principal) ?? d.ficha?.escrituras[0]
  const glosa = d.ficha?.glosas.find((g) => g.principal) ?? d.ficha?.glosas[0]

  return (
    <main className="container mx-auto max-w-3xl px-4 py-6 space-y-5">
      <Link href="/revision" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Volver a la bandeja
      </Link>

      {/* La ficha tal como está hoy */}
      {d.ficha && (
        <section className="flex gap-4 rounded-lg border p-4">
          {d.ficha.illustrationUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.ficha.illustrationUrl} alt="" className="h-24 w-24 rounded-md object-cover shrink-0" />
          )}
          <div className="min-w-0 space-y-1">
            <p className="text-xl font-semibold">{principal?.forma}</p>
            <p className="text-muted-foreground">{glosa?.texto}</p>
            <div className="flex flex-wrap gap-1 text-xs">
              {d.ficha.categoria && <Badge variant="outline">{d.ficha.categoria}</Badge>}
              <Badge variant="outline">{d.ficha.codigo}</Badge>
              {d.ficha.escrituras.length > 1 && <Badge variant="outline">{d.ficha.escrituras.length} escrituras</Badge>}
            </div>
            {d.ficha.audioUrl && <AudioPlayer src={d.ficha.audioUrl} wordLabel={principal?.forma ?? ""} />}
          </div>
        </section>
      )}

      {/* La propuesta */}
      <section className="rounded-lg border p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold">{desc.titulo}</h1>
          <Badge variant="secondary">{ESTADO[s.estado] ?? s.estado}</Badge>
          {s.territorio && <Badge variant="outline">{s.territorio.corto}</Badge>}
        </div>
        {desc.antes !== undefined ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-md bg-rose-50 p-3"><p className="text-xs text-muted-foreground">Hoy dice</p><p className="font-medium">{desc.antes}</p></div>
            <div className="rounded-md bg-emerald-50 p-3"><p className="text-xs text-muted-foreground">Se propone</p><p className="font-medium">{desc.despues}</p></div>
          </div>
        ) : desc.despues ? (
          <p className="rounded-md bg-emerald-50 p-3 font-medium">{desc.despues}</p>
        ) : null}
        {desc.nota && <p className="text-sm">{desc.nota}</p>}
        <p className="text-xs text-muted-foreground">Propuesta de {s.esMia ? "ti" : s.autor} · {fecha(s.creadoEn)}{s.version > 1 ? ` · corregida ${s.version - 1} ${s.version === 2 ? "vez" : "veces"}` : ""}</p>

        {s.esMia && (abierta || s.estado === "CAMBIOS_PEDIDOS") && (
          corrigiendo ? (
            <div className="space-y-2">
              <Textarea value={nuevoValor} onChange={(e) => setNuevoValor(e.target.value)} rows={2} />
              <div className="flex gap-2">
                <Button size="sm" onClick={guardarCorreccion}>Guardar corrección</Button>
                <Button size="sm" variant="ghost" onClick={() => setCorrigiendo(false)}>Cancelar</Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => {
                const c = s.contenido
                setNuevoValor(String((s.tipo === "RETIRAR" ? c.motivo : s.tipo === "CREAR" ? c.nasaYuwe : c.valor) ?? ""))
                setCorrigiendo(true)
              }}>Corregir mi propuesta</Button>
              <Button size="sm" variant="ghost" onClick={retirarPropuesta}>Retirar mi propuesta</Button>
            </div>
          )
        )}
      </section>

      {/* Votación */}
      <section className="rounded-lg border p-4 space-y-3">
        <h2 className="font-semibold">Votación</h2>
        <BarraVotos votos={d.votacion} porcentaje={d.regla.porcentaje} minimo={d.regla.minimo} />
        {aviso && <p className="text-sm text-emerald-700">{aviso}</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}

        {d.puedoVotar ? (
          <div className="space-y-2">
            {miVoto && <p className="text-sm">Tu voto actual: <strong>{DECISION[miVoto]?.texto}</strong>. Puedes cambiarlo.</p>}
            <Textarea
              placeholder="Comentario (obligatorio si pides cambios o votas en contra)"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              rows={2}
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={enviando} onClick={() => votar("APROBAR")} className="bg-emerald-700 hover:bg-emerald-800">
                <Check className="mr-1 h-4 w-4" />A favor
              </Button>
              <Button size="sm" disabled={enviando} variant="outline" onClick={() => votar("PEDIR_CAMBIOS")}>
                <MessageSquareWarning className="mr-1 h-4 w-4" />Pedir cambios
              </Button>
              <Button size="sm" disabled={enviando} variant="outline" onClick={() => votar("RECHAZAR")} className="text-rose-700">
                <X className="mr-1 h-4 w-4" />En contra
              </Button>
            </div>
          </div>
        ) : abierta ? (
          <p className="text-sm text-muted-foreground">
            {s.esMia ? "No puedes votar tu propia propuesta." : "Votan los representantes elegidos por el territorio."}
          </p>
        ) : null}

        {d.votos.length > 0 && (
          <ul className="space-y-1 text-sm">
            {d.votos.map((v, i) => (
              <li key={i} className={v.vigente ? "" : "opacity-50"}>
                <Badge variant="outline" className={DECISION[v.decision]?.clase}>{DECISION[v.decision]?.texto}</Badge>{" "}
                <span className="font-medium">{v.esMio ? "Tú" : v.quien}</span>
                {v.comentario && <span className="text-muted-foreground"> — {v.comentario}</span>}
                {!v.vigente && <span className="text-xs"> (sobre una versión anterior de la propuesta)</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Historial */}
      {d.versiones.length > 0 && (
        <section className="rounded-lg border p-4 space-y-2">
          <h2 className="flex items-center gap-1 font-semibold"><History className="h-4 w-4" />Historial de la ficha</h2>
          <ol className="space-y-2 text-sm">
            {d.versiones.map((v) => (
              <li key={v.numero} className="flex flex-wrap items-start justify-between gap-2 border-b pb-2 last:border-0">
                <div>
                  <span className="font-medium">Versión {v.numero}</span>{" "}
                  <span className="text-muted-foreground">· {fecha(v.creadoEn)}</span>
                  <p>{resumenVersion(v.datos)}</p>
                </div>
                {v.datos.campo && v.datos.antes !== undefined && d.ficha?.estado !== "RETIRADO" ? (
                  <Button size="sm" variant="ghost" onClick={() => proponerVolver(v.datos.antes, String(v.datos.campo))}>
                    Proponer volver a «{String(v.datos.antes ?? "vacío")}»
                  </Button>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      )}

      {d.otras.length > 0 && (
        <section className="rounded-lg border p-4 space-y-2">
          <h2 className="font-semibold">Otras propuestas sobre esta ficha</h2>
          <ul className="space-y-1 text-sm">
            {d.otras.map((o) => (
              <li key={o.id}>
                <Link className="underline" href={`/revision/${o.id}`}>{describe(o.tipo, o.contenido).titulo}</Link>{" "}
                <span className="text-muted-foreground">· {ESTADO[o.estado] ?? o.estado} · {fecha(o.creadoEn)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
