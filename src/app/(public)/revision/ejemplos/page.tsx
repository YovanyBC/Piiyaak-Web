"use client"

/**
 * /revision/ejemplos — Revisión comunitaria de los ejemplos de uso.
 * - Representantes del territorio: «Está bien» o «Pedir cambios» (75 % y al menos 3 votos).
 * - Colaboradores: «Sugerir un cambio» (frase, forma hablada o traducción); votan los representantes.
 */
import Link from "next/link"
import { Suspense, useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { Check, MessageSquareWarning, Pencil } from "lucide-react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { RevisionSinSesion } from "@/components/revision/revision-sin-sesion"
import { pedir } from "@/components/revision/textos"
import { explicarPieza } from "@/components/ejemplos-ficha"
import type { EjemploPublico } from "@/lib/ejemplos/ejemplos"
import type { SugerenciaEjemploVista } from "@/lib/ejemplos/revision"

type Item = EjemploPublico & { revision: { puedeVotar: boolean; sugerencias: SugerenciaEjemploVista[] } }

const FILTROS = [
  { id: "por-revisar", nombre: "Por revisar" },
  { id: "VALIDADO", nombre: "Validados" },
  { id: "todos", nombre: "Todos" },
]

function Votos({ s }: { s: Pick<SugerenciaEjemploVista, "aFavor" | "emitidos" | "faltanVotos"> }) {
  return (
    <span className="text-2xs text-muted-foreground">
      {s.aFavor} a favor de {s.emitidos} · se necesita 75 % y al menos 3 votos{s.faltanVotos ? ` · faltan ${s.faltanVotos}` : ""}
    </span>
  )
}

function Tarjeta({ e, onCambio }: { e: Item; onCambio: () => void }) {
  const [abierta, setAbierta] = useState<number | null>(null)
  const [modo, setModo] = useState<"" | "pedir" | "sugerir">("")
  const [comentario, setComentario] = useState("")
  const [rapida, setRapida] = useState(e.rapida ?? "")
  const [lenta, setLenta] = useState(e.lenta)
  const [es, setEs] = useState(e.es)
  const [msg, setMsg] = useState("")
  const validar = e.revision.sugerencias.find((s) => s.campo === "validar")
  const cambios = e.revision.sugerencias.filter((s) => s.campo === "ejemplo")

  const enviar = async (body: Record<string, unknown>, ok: string) => {
    setMsg("")
    try {
      await pedir(`/api/revision/ejemplos/${e.id}`, { method: "POST", body: JSON.stringify(body) })
      setMsg(ok)
      setModo("")
      setComentario("")
      onCambio()
    } catch (err) {
      setMsg((err as Error).message)
    }
  }

  return (
    <li className="rounded-xl border p-3">
      <div className="mb-1 flex flex-wrap gap-2 text-2xs text-muted-foreground">
        <span className="rounded bg-muted px-1.5 py-px">{e.etiqueta}</span>
        {e.territorio && <span>{e.territorio}</span>}
      </div>
      <p lang="pbb" className="flex flex-wrap gap-1 text-base font-semibold text-primary">
        {e.piezas.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setAbierta(abierta === i ? null : i)}
            className={`rounded border px-1.5 py-0.5 ${p.fichaId ? "border-primary/40" : "border-dashed border-amber-500/60"} ${abierta === i ? "ring-2 ring-primary" : ""}`}
            title="Ver de qué está hecha"
          >
            {p.texto}
          </button>
        ))}
      </p>
      {abierta !== null && e.piezas[abierta] && (
        <p className="mt-1 rounded bg-surface-container px-2 py-1 text-xs" lang="pbb">
          {explicarPieza(e.piezas[abierta]!) ?? `${e.piezas[abierta]!.texto} (sin piezas identificadas)`}
          {e.piezas[abierta]!.fichaId && (
            <>
              {" · "}
              <Link className="text-primary underline" href={`/palabra/${e.piezas[abierta]!.fichaId}`}>
                ficha
              </Link>
            </>
          )}
        </p>
      )}
      {e.rapida && e.rapida !== e.lenta && (
        <p lang="pbb" className="mt-1 text-xs text-muted-foreground">
          Palabra por palabra: {e.lenta}
        </p>
      )}
      <p className="mt-1 text-sm">{e.es}</p>

      {e.estado === "VALIDADO" ? (
        <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
          <Check className="h-3.5 w-3.5" aria-hidden /> Validado por la comunidad
        </p>
      ) : (
        <div className="mt-2 space-y-2">
          {validar && (
            <p className="text-xs">
              Validación: <Votos s={validar} />
              {validar.miVoto && <span className="ml-1 text-primary">· Tu voto: {validar.miVoto === "APROBAR" ? "Está bien" : "Pedir cambios"}</span>}
            </p>
          )}
          {validar?.comentarios.map((c, i) => (
            <p key={i} className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
              Comentario: {c}
            </p>
          ))}
          {cambios.map((s) => (
            <div key={s.id} className="rounded border border-dashed p-2 text-xs">
              <p className="font-medium">Cambio sugerido{s.esMia ? " (tuyo)" : ""}:</p>
              {s.valor.rapida && <p lang="pbb">Hablado: {s.valor.rapida}</p>}
              <p lang="pbb">Palabra por palabra: {s.valor.lenta}</p>
              <p>Español: {s.valor.es}</p>
              {s.comentario && <p className="text-muted-foreground">Motivo: {s.comentario}</p>}
              <Votos s={s} />
              {e.revision.puedeVotar && !s.esMia && (
                <div className="mt-1 flex gap-2">
                  <Button size="sm" className="h-7" onClick={() => enviar({ accion: "votar", decision: "APROBAR", sugerenciaId: s.id }, "Voto registrado.")}>
                    Apoyar este cambio
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7"
                    onClick={() => {
                      const c = window.prompt("¿Por qué no? (obligatorio)")
                      if (c?.trim()) enviar({ accion: "votar", decision: "RECHAZAR", sugerenciaId: s.id, comentario: c }, "Voto registrado.")
                    }}
                  >
                    No apoyar
                  </Button>
                </div>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {e.revision.puedeVotar && (
              <>
                <Button size="sm" onClick={() => enviar({ accion: "votar", decision: "APROBAR" }, "¡Gracias! Tu voto quedó registrado.")}>
                  <Check className="mr-1 h-4 w-4" aria-hidden /> Está bien
                </Button>
                <Button size="sm" variant="outline" onClick={() => setModo(modo === "pedir" ? "" : "pedir")}>
                  <MessageSquareWarning className="mr-1 h-4 w-4" aria-hidden /> Pedir cambios
                </Button>
              </>
            )}
            <Button size="sm" variant="outline" onClick={() => setModo(modo === "sugerir" ? "" : "sugerir")}>
              <Pencil className="mr-1 h-4 w-4" aria-hidden /> Sugerir un cambio
            </Button>
          </div>
          {modo === "pedir" && (
            <div className="grid gap-2">
              <Input value={comentario} onChange={(ev) => setComentario(ev.target.value)} placeholder="¿Qué hay que corregir?" maxLength={1000} />
              <Button size="sm" disabled={!comentario.trim()} onClick={() => enviar({ accion: "votar", decision: "PEDIR_CAMBIOS", comentario }, "Comentario enviado.")}>
                Enviar
              </Button>
            </div>
          )}
          {modo === "sugerir" && (
            <div className="grid gap-2 text-xs">
              <label>
                Como se dice (hablado)
                <Input className="mt-1" lang="pbb" value={rapida} onChange={(ev) => setRapida(ev.target.value)} maxLength={400} />
              </label>
              <label>
                Palabra por palabra (separado)
                <Input className="mt-1" lang="pbb" value={lenta} onChange={(ev) => setLenta(ev.target.value)} maxLength={400} />
              </label>
              <label>
                Español
                <Input className="mt-1" value={es} onChange={(ev) => setEs(ev.target.value)} maxLength={400} />
              </label>
              <label>
                Motivo (opcional)
                <Input className="mt-1" value={comentario} onChange={(ev) => setComentario(ev.target.value)} maxLength={1000} />
              </label>
              <Button size="sm" onClick={() => enviar({ accion: "sugerir", lenta, rapida, es, comentario }, "Sugerencia enviada. La votan los representantes.")}>
                Enviar sugerencia
              </Button>
            </div>
          )}
        </div>
      )}
      {msg && <p className="mt-1 text-xs text-secondary">{msg}</p>}
    </li>
  )
}

function RevisionEjemplos() {
  const { status } = useSession()
  const sp = useSearchParams()
  const id = sp?.get("id") ?? null
  const [filtro, setFiltro] = useState("por-revisar")
  const [q, setQ] = useState("")
  const [items, setItems] = useState<Item[] | null>(null)

  const cargar = useCallback(() => {
    const u = new URLSearchParams({ estado: filtro })
    if (q.trim()) u.set("q", q.trim())
    if (id) u.set("id", id)
    Promise.resolve()
      .then(() => fetch(`/api/revision/ejemplos?${u}`))
      .then((r) => (r?.ok ? r.json() : { ejemplos: [] }))
      .then((d: { ejemplos?: Item[] }) => setItems(d.ejemplos ?? []))
      .catch(() => setItems([]))
  }, [filtro, q, id])

  useEffect(() => {
    if (status === "authenticated") cargar()
  }, [status, cargar])

  if (status === "loading") return <Skeleton className="mx-auto mt-8 h-40 max-w-3xl" />
  if (status !== "authenticated") return <RevisionSinSesion />

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <Breadcrumbs items={[{ label: "Revisión comunitaria", href: "/revision" }, { label: "Ejemplos" }]} />
      <h1 className="mt-2 font-sans text-2xl font-bold">Revisar ejemplos</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Toca cada palabra para ver de qué está hecha. Si eres representante del territorio, vota «Está bien» o pide cambios: el ejemplo queda validado con el 75 % de los votos y al menos 3. Cualquier colaborador puede sugerir un cambio.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {FILTROS.map((f) => (
          <Button key={f.id} size="sm" variant={filtro === f.id ? "default" : "outline"} onClick={() => setFiltro(f.id)}>
            {f.nombre}
          </Button>
        ))}
        <Input className="h-8 max-w-56" placeholder="Buscar…" value={q} onChange={(ev) => setQ(ev.target.value)} aria-label="Buscar ejemplos" />
      </div>
      {items === null ? (
        <Skeleton className="mt-4 h-40" />
      ) : items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No hay ejemplos en esta lista.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {items.map((e) => (
            <Tarjeta key={e.id} e={e} onCambio={cargar} />
          ))}
        </ul>
      )}
    </main>
  )
}

export default function RevisionEjemplosPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto mt-8 h-40 max-w-3xl" />}>
      <RevisionEjemplos />
    </Suspense>
  )
}
