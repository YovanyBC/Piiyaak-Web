"use client"

/**
 * Ejemplos de uso: el equipo agrega frases (Propuesta PIIYAAK) y revisa las
 * que proponen los colaboradores: corrige, enlaza cada palabra con su ficha,
 * publica, valida o archiva. Nada se borra.
 */
import { useCallback, useEffect, useState } from "react"
import { Link2, Link2Off } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

type Terr = { id: string; corto?: string; nombre: string }
type Segmento = { texto: string; tipo: "raiz" | "morfema" | "union" | "desconocido"; fichaId?: string | null; morfemaId?: string | null }
type Pieza = {
  orden: number
  texto: string
  fichaId: string | null
  segmentos?: Segmento[] | null
  ficha: { id: string; codigo: string; glosas?: { texto: string }[] } | null
}
type MorfemaLista = { id: string; forma: string; significado: string; territorioId: string | null }

/** Sufijos y prefijos para elegir al corregir las piezas (se cargan una vez). */
let morfemasCache: Promise<MorfemaLista[]> | null = null
function cargarMorfemas() {
  morfemasCache ??= Promise.resolve()
    .then(() => fetch("/api/admin/gramatica/morfemas"))
    .then((r) => (r?.ok ? r.json() : { morfemas: [] }))
    .then((d: { morfemas?: MorfemaLista[] }) => d.morfemas ?? [])
    .catch(() => [])
  return morfemasCache
}

/** Corrige las piezas de una palabra: raíz y sufijos. */
function EditorPiezas({ pieza, onGuardar }: { pieza: Pieza; onGuardar: (s: Segmento[] | null) => void }) {
  const [morfemas, setMorfemas] = useState<MorfemaLista[]>([])
  const [segs, setSegs] = useState<Segmento[]>(pieza.segmentos ?? [{ texto: pieza.texto, tipo: pieza.fichaId ? "raiz" : "desconocido", fichaId: pieza.fichaId }])
  useEffect(() => {
    let vivo = true
    cargarMorfemas().then((m) => vivo && setMorfemas(m))
    return () => {
      vivo = false
    }
  }, [])
  const cambiar = (i: number, c: Partial<Segmento>) => setSegs((l) => l.map((x, j) => (j === i ? { ...x, ...c } : x)))
  const unido = segs.map((x) => x.texto).join("")
  return (
    <div className="mt-2 rounded border border-dashed p-2 text-xs">
      <p className="mb-1 font-medium">Piezas de «{pieza.texto}»</p>
      {segs.map((x, i) => (
        <div key={i} className="mb-1 flex flex-wrap items-center gap-1">
          <Input className="h-7 w-24" lang="pbb" value={x.texto} onChange={(ev) => cambiar(i, { texto: ev.target.value })} aria-label="Texto de la pieza" />
          <select
            className="h-7 rounded border bg-background px-1"
            value={x.tipo}
            onChange={(ev) => cambiar(i, { tipo: ev.target.value as Segmento["tipo"] })}
            aria-label="Tipo de pieza"
          >
            <option value="raiz">Raíz (ficha)</option>
            <option value="morfema">Sufijo / prefijo</option>
            <option value="union">Vocal de unión</option>
            <option value="desconocido">Sin identificar</option>
          </select>
          {x.tipo === "morfema" && (
            <select
              className="h-7 max-w-56 rounded border bg-background px-1"
              value={x.morfemaId ?? ""}
              onChange={(ev) => cambiar(i, { morfemaId: ev.target.value || null })}
              aria-label="Cuál sufijo"
            >
              <option value="">— elegir —</option>
              {morfemas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.forma} — {m.significado}
                  {m.territorioId ? "" : " (general)"}
                </option>
              ))}
            </select>
          )}
          {x.tipo === "raiz" && <span className="text-muted-foreground">{x.fichaId === pieza.fichaId && pieza.ficha ? `${pieza.ficha.codigo} ${pieza.ficha.glosas?.[0]?.texto ?? ""}` : x.fichaId ? "enlazada" : "elige la ficha arriba"}</span>}
          <Button size="sm" variant="ghost" className="h-7 px-1" onClick={() => setSegs((l) => l.filter((_, j) => j !== i))} disabled={segs.length < 2}>
            Quitar
          </Button>
        </div>
      ))}
      {unido !== pieza.texto && <p className="text-amber-700 dark:text-amber-300">Las piezas juntas dicen «{unido}», no «{pieza.texto}».</p>}
      <div className="mt-1 flex gap-2">
        <Button size="sm" variant="outline" className="h-7" onClick={() => setSegs((l) => [...l, { texto: "", tipo: "morfema" }])}>
          Agregar pieza
        </Button>
        <Button size="sm" className="h-7" onClick={() => onGuardar(segs.filter((x) => x.texto.trim()).map((x) => (x.tipo === "raiz" ? { ...x, fichaId: x.fichaId ?? pieza.fichaId } : x)))}>
          Guardar piezas
        </Button>
      </div>
    </div>
  )
}
type Ejemplo = {
  id: string
  lenta: string
  rapida: string | null
  es: string
  estado: string
  origen: string
  territorioId: string | null
  piezas: Pieza[]
}
type FichaBuscada = { id: string; spanish: string; nasaYuwe: string }

const ESTADOS: { id: string; nombre: string }[] = [
  { id: "", nombre: "Todos (sin archivados)" },
  { id: "EN_REVISION", nombre: "Por revisar" },
  { id: "SEGUN_FUENTE", nombre: "Publicados (sin validar)" },
  { id: "VALIDADO", nombre: "Validados" },
  { id: "CAMBIOS_PEDIDOS", nombre: "Con cambios pedidos" },
  { id: "RETIRADO", nombre: "Archivados" },
]
const NOMBRE_ESTADO: Record<string, string> = {
  EN_REVISION: "Por revisar",
  SEGUN_FUENTE: "Publicado (sin validar)",
  VALIDADO: "Validado",
  CAMBIOS_PEDIDOS: "Cambios pedidos",
  RETIRADO: "Archivado",
}
const ORIGEN: Record<string, string> = { PROPIO: "Propuesta PIIYAAK", COMUNIDAD: "Colaborador", FUENTE: "Según la fuente" }

export default function EjemplosAdminPage() {
  const [terrs, setTerrs] = useState<Terr[]>([])
  const [estado, setEstado] = useState("EN_REVISION")
  const [q, setQ] = useState("")
  const [lista, setLista] = useState<Ejemplo[] | null>(null)
  const [error, setError] = useState("")

  const cargar = useCallback(() => {
    const p = new URLSearchParams({ estado, q })
    pedir<{ ejemplos: Ejemplo[] }>(`/api/admin/ejemplos?${p}`)
      .then((r) => setLista(r.ejemplos))
      .catch((e: Error) => setError(e.message))
  }, [estado, q])

  useEffect(() => {
    pedir<{ territorios: Terr[] }>("/api/territorios?todos=1").then((r) => setTerrs(r.territorios)).catch(() => {})
  }, [])
  useEffect(() => {
    const t = setTimeout(cargar, 250)
    return () => clearTimeout(t)
  }, [cargar])

  const cambiar = async (id: string, cambios: Record<string, unknown>) => {
    setError("")
    try {
      await pedir(`/api/admin/ejemplos/${id}`, { method: "PATCH", body: JSON.stringify(cambios) })
      cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Ejemplos"
        description="Frases de uso enlazadas a las fichas. Lo que agrega el equipo se publica como Propuesta PIIYAAK (sin validar); lo que proponen los colaboradores espera revisión."
      />
      <NuevoEjemplo terrs={terrs} onCreado={cargar} />
      <div className="mb-3 mt-6 flex flex-wrap items-end gap-2">
        <label className="text-xs">
          Mostrar
          <select className="mt-1 h-9 rounded-md border bg-background px-2 text-sm" value={estado} onChange={(e) => setEstado(e.target.value)}>
            {ESTADOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Buscar
          <Input className="mt-1 h-9 w-56" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Frase o traducción" />
        </label>
      </div>
      {error && <p className="mb-2 text-sm text-destructive">{error}</p>}
      {lista === null ? (
        <p className="text-sm text-muted-foreground">Cargando…</p>
      ) : lista.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay ejemplos en esta lista.</p>
      ) : (
        <ul className="grid gap-3">
          {lista.map((e) => (
            <FilaEjemplo key={e.id} e={e} terrs={terrs} onCambiar={(c) => cambiar(e.id, c)} />
          ))}
        </ul>
      )}
    </>
  )
}

function NuevoEjemplo({ terrs, onCreado }: { terrs: Terr[]; onCreado: () => void }) {
  const [lenta, setLenta] = useState("")
  const [rapida, setRapida] = useState("")
  const [es, setEs] = useState("")
  const [territorioId, setTerritorioId] = useState("wila")
  const [msg, setMsg] = useState("")
  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setMsg("")
    try {
      await pedir("/api/admin/ejemplos", { method: "POST", body: JSON.stringify({ lenta, rapida, es, territorioId }) })
      setLenta("")
      setRapida("")
      setEs("")
      setMsg("Guardado. Revisa abajo que cada palabra quedó enlazada a su ficha.")
      onCreado()
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  return (
    <form onSubmit={guardar} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
      <p className="text-sm font-semibold sm:col-span-2">Agregar ejemplo (Propuesta PIIYAAK)</p>
      <label className="text-xs">
        Frase en Nasa Yuwe
        <Input className="mt-1" lang="pbb" value={lenta} onChange={(e) => setLenta(e.target.value)} placeholder="Palabra por palabra" />
      </label>
      <label className="text-xs">
        Forma hablada o rápida (opcional)
        <Input className="mt-1" lang="pbb" value={rapida} onChange={(e) => setRapida(e.target.value)} placeholder="Como se dice de corrido" />
      </label>
      <label className="text-xs">
        Traducción al español
        <Input className="mt-1" value={es} onChange={(e) => setEs(e.target.value)} />
      </label>
      <label className="text-xs">
        Territorio
        <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={territorioId} onChange={(e) => setTerritorioId(e.target.value)}>
          {terrs.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" size="sm" disabled={!lenta.trim() || !es.trim()}>
          Guardar y publicar
        </Button>
        {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
      </div>
    </form>
  )
}

function FilaEjemplo({ e, terrs, onCambiar }: { e: Ejemplo; terrs: Terr[]; onCambiar: (c: Record<string, unknown>) => void }) {
  const [editando, setEditando] = useState(false)
  const [lenta, setLenta] = useState(e.lenta)
  const [rapida, setRapida] = useState(e.rapida ?? "")
  const [es, setEs] = useState(e.es)
  const [pieza, setPieza] = useState<number | null>(null)
  const terr = terrs.find((t) => t.id === e.territorioId)
  const sinEnlace = e.piezas.filter((p) => !p.fichaId).length

  return (
    <li className="rounded-lg border p-3">
      <div className="mb-1 flex flex-wrap gap-2 text-2xs text-muted-foreground">
        <span className="rounded bg-muted px-1.5 py-px">{NOMBRE_ESTADO[e.estado] ?? e.estado}</span>
        <span>{ORIGEN[e.origen] ?? e.origen}</span>
        {terr && <span>· {terr.corto ?? terr.nombre}</span>}
        {sinEnlace > 0 && <span className="text-amber-700 dark:text-amber-300">· {sinEnlace} palabra(s) sin ficha</span>}
      </div>
      {editando ? (
        <div className="grid gap-2">
          <Input lang="pbb" value={lenta} onChange={(ev) => setLenta(ev.target.value)} aria-label="Frase en Nasa Yuwe" />
          <Input lang="pbb" value={rapida} onChange={(ev) => setRapida(ev.target.value)} placeholder="Forma hablada (opcional)" aria-label="Forma hablada" />
          <Input value={es} onChange={(ev) => setEs(ev.target.value)} aria-label="Traducción" />
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                onCambiar({ lenta, rapida, es })
                setEditando(false)
              }}
            >
              Guardar cambios
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditando(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="flex flex-wrap gap-1" lang="pbb">
            {e.piezas.map((p) => (
              <button
                key={p.orden}
                type="button"
                onClick={() => setPieza(pieza === p.orden ? null : p.orden)}
                title={p.fichaId ? `Enlazada a ${p.ficha?.codigo ?? "ficha"} — toca para cambiar` : "Sin ficha — toca para enlazar"}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-sm ${
                  p.fichaId ? "border-primary/40 bg-primary/5 text-primary" : "border-dashed border-amber-500/60 text-foreground"
                } ${pieza === p.orden ? "ring-2 ring-primary" : ""}`}
              >
                {p.fichaId ? <Link2 className="h-3 w-3" aria-hidden /> : <Link2Off className="h-3 w-3 opacity-60" aria-hidden />}
                {p.texto}
                {p.segmentos && p.segmentos.length > 1 && (
                  <span className="text-2xs text-muted-foreground">({p.segmentos.map((x) => x.texto).join(" + ")})</span>
                )}
              </button>
            ))}
          </p>
          {e.rapida && e.rapida !== e.lenta && (
            <p className="mt-1 text-xs text-muted-foreground" lang="pbb">
              Palabra por palabra: {e.lenta}
            </p>
          )}
          <p className="mt-1 text-sm">{e.es}</p>
        </>
      )}
      {pieza !== null && !editando && (
        <EnlazarPieza
          territorioId={e.territorioId}
          texto={e.piezas.find((p) => p.orden === pieza)?.texto ?? ""}
          enlazada={!!e.piezas.find((p) => p.orden === pieza)?.fichaId}
          onElegir={(fichaId) => {
            onCambiar({ enlaces: [{ orden: pieza, fichaId }] })
            setPieza(null)
          }}
        />
      )}
      {pieza !== null && !editando && e.piezas.find((p) => p.orden === pieza) && (
        <EditorPiezas
          key={`${e.id}-${pieza}`}
          pieza={e.piezas.find((p) => p.orden === pieza)!}
          onGuardar={(segmentos) => {
            onCambiar({ segmentos: [{ orden: pieza, segmentos }] })
            setPieza(null)
          }}
        />
      )}
      {!editando && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditando(true)}>
            Corregir
          </Button>
          <Button size="sm" variant="outline" onClick={() => onCambiar({ reanalizar: true })} title="Partir otra vez las palabras en raíz y sufijos (conserva los enlaces puestos a mano)">
            Volver a analizar
          </Button>
          {e.estado !== "SEGUN_FUENTE" && e.estado !== "VALIDADO" && (
            <Button size="sm" onClick={() => onCambiar({ estado: "SEGUN_FUENTE" })}>
              Publicar (sin validar)
            </Button>
          )}
          {e.estado !== "VALIDADO" && (
            <Button size="sm" variant="outline" onClick={() => onCambiar({ estado: "VALIDADO" })}>
              Marcar validado
            </Button>
          )}
          {e.estado !== "CAMBIOS_PEDIDOS" && e.estado !== "RETIRADO" && (
            <Button size="sm" variant="ghost" onClick={() => onCambiar({ estado: "CAMBIOS_PEDIDOS" })}>
              Pedir cambios
            </Button>
          )}
          {e.estado === "RETIRADO" ? (
            <Button size="sm" variant="ghost" onClick={() => onCambiar({ estado: "EN_REVISION" })}>
              Recuperar
            </Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => onCambiar({ estado: "RETIRADO" })}>
              Archivar
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

function EnlazarPieza({
  territorioId,
  texto,
  enlazada,
  onElegir,
}: {
  territorioId: string | null
  texto: string
  enlazada: boolean
  onElegir: (fichaId: string | null) => void
}) {
  const [q, setQ] = useState("")
  const [res, setRes] = useState<FichaBuscada[]>([])
  useEffect(() => {
    if (!q.trim()) return
    const t = setTimeout(() => {
      pedir<{ fichas: FichaBuscada[] }>(`/api/admin/carga/buscar?q=${encodeURIComponent(q)}&territorio=${territorioId ?? "wila"}`)
        .then((r) => setRes(r.fichas))
        .catch(() => setRes([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q, territorioId])
  return (
    <div className="mt-2 rounded-md border border-dashed bg-muted/30 p-2">
      <p className="text-xs text-muted-foreground">
        ¿Qué palabra es «<span lang="pbb">{texto}</span>»? Busca su ficha por el español.
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <Input className="h-8 w-56" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: casa" />
        {enlazada && (
          <Button size="sm" variant="ghost" onClick={() => onElegir(null)}>
            Quitar enlace
          </Button>
        )}
      </div>
      {q.trim() !== "" && res.length > 0 && (
        <ul className="mt-1 grid gap-1">
          {res.slice(0, 8).map((f) => (
            <li key={f.id}>
              <button type="button" className="text-left text-sm hover:underline" onClick={() => onElegir(f.id)}>
                <b lang="pbb">{f.nasaYuwe}</b> — {f.spanish}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
