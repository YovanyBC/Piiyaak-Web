"use client"

/**
 * Carga rápida por territorio: como una hoja de cálculo. Se elige el
 * territorio y la fuente una vez; luego, fila por fila: español → forma →
 * página, Enter guarda y abre la siguiente.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { Check, Plus, Undo2 } from "lucide-react"
import { CATEGORY_LABELS } from "@/components/word-detail"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

type Terr = { id: string; nombre: string; publico?: boolean }
type Fuente = { id: string; codigo: string; nombre: string; anio: number | null; territorioId: string | null }
type Ficha = { id: string; spanish: string; nasaYuwe: string; otros: string[]; enTerritorio: { id: string; forma: string }[] }
type Forma = { forma: string; delTerritorio: boolean }
type Hecha = { escrituraId: string; spanish: string; forma: string; pagina: string; deshecha?: boolean; nueva?: boolean }

function useDebounce<T>(v: T, ms = 200) {
  const [d, setD] = useState(v)
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms)
    return () => clearTimeout(t)
  }, [v, ms])
  return d
}

/** Lista desplegable navegable con flechas. */
function Sugerencias<T>({ items, activa, render, onElegir }: { items: T[]; activa: number; render: (x: T) => React.ReactNode; onElegir: (x: T) => void }) {
  if (!items.length) return null
  return (
    <ul role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-popover p-1 shadow-lg">
      {items.map((x, i) => (
        <li key={i} role="option" aria-selected={i === activa}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              onElegir(x)
            }}
            className={`w-full rounded px-2 py-1.5 text-left text-sm ${i === activa ? "bg-primary/15" : "hover:bg-muted"}`}
          >
            {render(x)}
          </button>
        </li>
      ))}
    </ul>
  )
}

export default function CargaRapidaPage() {
  const [terrs, setTerrs] = useState<Terr[]>([])
  const [fuentes, setFuentes] = useState<Fuente[]>([])
  const [territorioId, setTerritorioId] = useState("toribio")
  const [fuenteId, setFuenteId] = useState("")
  const [aportante, setAportante] = useState("")
  const [hechas, setHechas] = useState<Hecha[]>([])
  const [error, setError] = useState("")

  // Fila en edición
  const [esp, setEsp] = useState("")
  const [ficha, setFicha] = useState<Ficha | null>(null)
  const [forma, setForma] = useState("")
  const [pagina, setPagina] = useState("")
  const [fichas, setFichas] = useState<Ficha[]>([])
  const [formas, setFormas] = useState<Forma[]>([])
  const [act, setAct] = useState(0)
  const [foco, setFoco] = useState<"esp" | "forma" | null>("esp")
  const [guardando, setGuardando] = useState(false)
  // Ficha nueva cuando el español no existe todavía.
  const [creando, setCreando] = useState(false)
  const [formaWila, setFormaWila] = useState("")
  const [categoria, setCategoria] = useState("")
  const refEsp = useRef<HTMLInputElement>(null)
  const refForma = useRef<HTMLInputElement>(null)
  const refPag = useRef<HTMLInputElement>(null)

  useEffect(() => {
    pedir<{ territorios: Terr[] }>("/api/territorios?todos=1").then((r) => setTerrs(r.territorios)).catch(() => {})
    pedir<{ obras?: Fuente[] } | Fuente[]>("/api/admin/fuentes/obras")
      .then((r) => setFuentes(Array.isArray(r) ? r : (r.obras ?? [])))
      .catch(() => {})
  }, [])
  // La obra del territorio se propone sola (p. ej. Pthüuse'nxi ya'ja para Toribío).
  useEffect(() => {
    const delTerr = fuentes.find((f) => f.territorioId === territorioId)
    if (delTerr) setFuenteId(delTerr.id)
  }, [territorioId, fuentes])

  const qEsp = useDebounce(esp)
  useEffect(() => {
    if (!qEsp.trim() || ficha) return setFichas([])
    pedir<{ fichas: Ficha[] }>(`/api/admin/carga/buscar?q=${encodeURIComponent(qEsp)}&territorio=${territorioId}`)
      .then((r) => {
        setFichas(r.fichas)
        setAct(0)
      })
      .catch(() => setFichas([]))
  }, [qEsp, territorioId, ficha])

  const qForma = useDebounce(forma)
  useEffect(() => {
    if (!qForma.trim()) return setFormas([])
    pedir<{ formas: Forma[] }>(`/api/admin/carga/formas?prefijo=${encodeURIComponent(qForma)}&territorio=${territorioId}`)
      .then((r) => {
        setFormas(r.formas.filter((f) => f.forma !== qForma))
        setAct(0)
      })
      .catch(() => setFormas([]))
  }, [qForma, territorioId])

  const elegirFicha = (f: Ficha) => {
    setFicha(f)
    setEsp(f.spanish)
    setFichas([])
    setFoco("forma")
    setTimeout(() => refForma.current?.focus(), 0)
  }

  const referencia = () => (pagina.trim() ? `Pág ${pagina.trim().replace(/^p(á|a)g\.?\s*/i, "")}` : "")

  const guardar = useCallback(async () => {
    if (!ficha || !forma.trim() || guardando) return
    setGuardando(true)
    setError("")
    try {
      const r = await pedir<{ id: string }>(`/api/admin/fichas/${ficha.id}/escrituras`, {
        method: "POST",
        body: JSON.stringify({ forma: forma.trim(), territorioId, fuenteId, referencia: referencia(), aportante }),
      })
      setHechas((h) => [{ escrituraId: r.id, spanish: ficha.spanish, forma: forma.trim(), pagina }, ...h])
      // La página se queda: en una cartilla se siguen varias de la misma página.
      setEsp("")
      setFicha(null)
      setForma("")
      setFormas([])
      setFoco("esp")
      setTimeout(() => refEsp.current?.focus(), 0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }, [ficha, forma, territorioId, fuenteId, pagina, aportante, guardando])

  /**
   * Crea la ficha nueva y su forma en el territorio:
   * - con forma de Kwẽe Zi'j: esa queda como principal y la del territorio se agrega;
   * - sin ella: la del territorio queda como principal (con su fuente y página).
   */
  const crearFicha = async () => {
    const spanish = esp.trim()
    const fTerr = forma.trim()
    const fWila = formaWila.trim()
    if (!spanish || !fTerr || guardando) return
    setGuardando(true)
    setError("")
    try {
      const { word } = await pedir<{ word: { id: string } }>("/api/admin/words", {
        method: "POST",
        body: JSON.stringify({ spanish, nasaYuwe: fWila || fTerr, category: categoria || null, status: "PUBLISHED" }),
      })
      let escrituraId = ""
      if (fWila && territorioId !== "wila") {
        const r = await pedir<{ id: string }>(`/api/admin/fichas/${word.id}/escrituras`, {
          method: "POST",
          body: JSON.stringify({ forma: fTerr, territorioId, fuenteId, referencia: referencia(), aportante }),
        })
        escrituraId = r.id
      } else {
        // La principal se creó como de Kwẽe Zi'j: se pasa al territorio con su fuente.
        const d = await pedir<{ escrituras: { id: string; principal: boolean }[] }>(`/api/admin/fichas/${word.id}`)
        const p = d.escrituras.find((e) => e.principal)
        if (!p) throw new Error("La ficha se creó, pero no se encontró su forma principal. Revísala en Fichas.")
        await pedir(`/api/admin/escrituras/${p.id}`, {
          method: "PATCH",
          body: JSON.stringify({ territorioId, fuenteId, referencia: referencia(), aportante }),
        })
        escrituraId = p.id
      }
      setHechas((h) => [{ escrituraId, spanish, forma: fTerr, pagina, nueva: true }, ...h])
      setEsp("")
      setForma("")
      setFormaWila("")
      setCategoria("")
      setCreando(false)
      setFoco("esp")
      setTimeout(() => refEsp.current?.focus(), 0)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setGuardando(false)
    }
  }

  const deshacer = async (h: Hecha) => {
    try {
      await pedir(`/api/admin/escrituras/${h.escrituraId}`, { method: "PATCH", body: JSON.stringify({ retirar: true }) })
      setHechas((xs) => xs.map((x) => (x.escrituraId === h.escrituraId ? { ...x, deshecha: true } : x)))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const teclas = (lista: unknown[], elegir: (i: number) => void, enter: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && lista.length) {
      e.preventDefault()
      setAct((a) => Math.min(a + 1, lista.length - 1))
    } else if (e.key === "ArrowUp" && lista.length) {
      e.preventDefault()
      setAct((a) => Math.max(a - 1, 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (lista.length) elegir(act)
      else enter()
    } else if (e.key === "Escape") {
      setFichas([])
      setFormas([])
    }
  }

  const iniciarCreacion = () => {
    setCreando(true)
    setFichas([])
    setFoco("forma")
    setTimeout(() => refForma.current?.focus(), 0)
  }

  const nombreTerr = terrs.find((t) => t.id === territorioId)?.nombre ?? territorioId
  const ya = ficha?.enTerritorio ?? []
  return (
    <>
      <AdminPageHeader
        title="Carga rápida por territorio"
        description="Para pasar una cartilla o un diccionario: busca la palabra en español, escribe la forma y Enter. La página y la fuente se quedan para la siguiente."
      />
      <div className="mb-4 grid gap-2 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs">
          Territorio
          <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={territorioId} onChange={(e) => setTerritorioId(e.target.value)}>
            {terrs.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
                {t.publico === false ? " (oculto)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Fuente
          <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={fuenteId} onChange={(e) => setFuenteId(e.target.value)}>
            <option value="">Sin fuente · responsable PIIYAAK</option>
            {fuentes.map((f) => (
              <option key={f.id} value={f.id}>
                {f.codigo} · {f.nombre}
                {f.anio ? ` (${f.anio})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Página (se mantiene)
          <Input ref={refPag} className="mt-1" value={pagina} onChange={(e) => setPagina(e.target.value)} placeholder="31" />
        </label>
        <label className="text-xs">
          Quién aportó (opcional)
          <Input className="mt-1" value={aportante} onChange={(e) => setAportante(e.target.value)} placeholder="" />
        </label>
      </div>

      <div className="rounded-lg border p-3">
        <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_auto]">
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs text-muted-foreground" htmlFor="c-esp">
                Español
              </label>
              {/* Siempre a mano (arriba, para que las sugerencias no lo tapen): crear
                  una ficha nueva con lo escrito, aunque haya palabras parecidas. */}
              {esp.trim() && !ficha && !creando && (
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline"
                  title="Atajo: Ctrl + Enter (o Alt + N) en el campo Español"
                  onClick={iniciarCreacion}
                >
                  <Plus className="h-3 w-3" aria-hidden /> Crear ficha «{esp.trim()}»
                </button>
              )}
            </div>
            <Input
              id="c-esp"
              ref={refEsp}
              autoFocus
              value={esp}
              autoComplete="off"
              onFocus={() => setFoco("esp")}
              onChange={(e) => {
                setEsp(e.target.value)
                setFicha(null)
                setCreando(false)
              }}
              onKeyDown={(e) => {
                // Atajo para crear ficha nueva aunque haya sugerencias parecidas.
                if ((e.key === "Enter" && (e.ctrlKey || e.metaKey)) || (e.altKey && e.key.toLowerCase() === "n")) {
                  e.preventDefault()
                  if (esp.trim()) iniciarCreacion()
                  return
                }
                teclas(fichas, (i) => elegirFicha(fichas[i]!), () => fichas[0] && elegirFicha(fichas[0]))(e)
              }}
              placeholder="perro"
            />
            {foco === "esp" && (
              <Sugerencias
                items={fichas}
                activa={act}
                onElegir={elegirFicha}
                render={(f) => (
                  <span>
                    <b>{f.spanish}</b> · <span lang="pbb">{f.nasaYuwe}</span>
                    {f.otros.length > 0 && <span className="text-muted-foreground"> ({f.otros.join(", ")})</span>}
                    {f.enTerritorio.length > 0 && <span className="ml-1 text-xs text-amber-700">ya tiene: {f.enTerritorio.map((x) => x.forma).join(", ")}</span>}
                  </span>
                )}
              />
            )}
            {esp.trim() && qEsp.trim() === esp.trim() && !ficha && !creando && fichas.length === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                No hay ficha con «{qEsp.trim()}».{" "}
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-2 hover:underline"
                  onClick={iniciarCreacion}
                >
                  <Plus className="h-3 w-3" aria-hidden /> Crear ficha nueva
                </button>
              </p>
            )}
          </div>
          <div className="relative">
            <label className="text-xs text-muted-foreground" htmlFor="c-forma">
              Forma en {nombreTerr}
            </label>
            <Input
              id="c-forma"
              ref={refForma}
              lang="pbb"
              value={forma}
              autoComplete="off"
              disabled={!ficha && !creando}
              onFocus={() => setFoco("forma")}
              onChange={(e) => setForma(e.target.value)}
              onKeyDown={teclas(formas, (i) => setForma(formas[i]!.forma), () => void (creando ? crearFicha() : guardar()))}
              placeholder={ficha ? `Kwẽe Zi'j: ${ficha.nasaYuwe}` : creando ? "Forma de la cartilla" : "Elige primero la palabra"}
            />
            {foco === "forma" && (
              <Sugerencias
                items={formas}
                activa={act}
                onElegir={(f) => {
                  setForma(f.forma)
                  setFormas([])
                }}
                render={(f) => (
                  <span lang="pbb">
                    {f.forma}
                    {f.delTerritorio && <span className="ml-1 text-xs text-muted-foreground">· ya usada aquí</span>}
                  </span>
                )}
              />
            )}
          </div>
          <div className="flex items-end">
            {creando ? (
              <Button onClick={() => void crearFicha()} disabled={!esp.trim() || !forma.trim() || guardando}>
                Crear ↵
              </Button>
            ) : (
              <Button onClick={() => void guardar()} disabled={!ficha || !forma.trim() || guardando}>
                Guardar ↵
              </Button>
            )}
          </div>
        </div>
        {creando && (
          <div className="mt-3 grid gap-2 rounded-md border border-dashed bg-muted/30 p-3 sm:grid-cols-[1fr_1fr_auto]">
            <p className="text-xs text-muted-foreground sm:col-span-3">
              Ficha nueva para «{esp.trim()}». Si la palabra no tiene género, escribe en español las dos formas (gato, gata). Se publica con la forma de {nombreTerr}
              {territorioId !== "wila" ? (
                <>
                  . Si sabes la forma de Kwẽe Zi&apos;j, escríbela y queda como principal; si no, la principal será la de {nombreTerr} (el sitio
                  dirá que aún no está la de Kwẽe Zi&apos;j).
                </>
              ) : (
                "."
              )}
            </p>
            {territorioId !== "wila" && (
              <label className="text-xs">
                Forma en Kwẽe Zi&apos;j (opcional)
                <Input className="mt-1" lang="pbb" value={formaWila} onChange={(e) => setFormaWila(e.target.value)} placeholder="Si se conoce" />
              </label>
            )}
            <label className="text-xs">
              Categoría (opcional)
              <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Sin categoría</option>
                {Object.entries(CATEGORY_LABELS).map(([id, nombre]) => (
                  <option key={id} value={id}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <Button variant="ghost" size="sm" onClick={() => setCreando(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
        {ficha && ya.length > 0 && (
          <p className="mt-2 text-xs text-amber-700">
            Esta ficha ya tiene en {nombreTerr}: {ya.map((x) => x.forma).join(", ")}. Si guardas, queda como otra forma.
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Flechas ↑↓ para elegir, Enter para aceptar, Ctrl + Enter para crear ficha nueva. Con la sugerencia de forma abierta, Enter la toma; Enter otra vez guarda.
        </p>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      </div>

      {hechas.length > 0 && (
        <div className="mt-4 rounded-lg border">
          <p className="border-b px-3 py-2 text-sm font-medium">Agregadas en esta sesión ({hechas.filter((h) => !h.deshecha).length})</p>
          <ul className="divide-y text-sm">
            {hechas.map((h) => (
              <li key={h.escrituraId} className={`flex items-center gap-3 px-3 py-1.5 ${h.deshecha ? "text-muted-foreground line-through" : ""}`}>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden />
                <span className="w-40 truncate">{h.spanish}</span>
                <b lang="pbb">{h.forma}</b>
                {h.pagina && <span className="text-xs text-muted-foreground">Pág {h.pagina}</span>}
                {h.nueva && <span className="rounded bg-emerald-100 px-1.5 text-2xs text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">ficha nueva</span>}
                {!h.deshecha && !h.nueva && (
                  <button type="button" onClick={() => deshacer(h)} className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
                    <Undo2 className="h-3.5 w-3.5" aria-hidden /> Deshacer
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
