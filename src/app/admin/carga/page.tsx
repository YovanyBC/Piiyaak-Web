"use client"

/**
 * Carga rápida por territorio: como una hoja de cálculo. Se elige el
 * territorio y la fuente una vez; luego, fila por fila: español → forma →
 * página, Enter guarda y abre la siguiente.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { Check, Undo2 } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

type Terr = { id: string; nombre: string; publico?: boolean }
type Fuente = { id: string; codigo: string; nombre: string; anio: number | null; territorioId: string | null }
type Ficha = { id: string; spanish: string; nasaYuwe: string; otros: string[]; enTerritorio: { id: string; forma: string }[] }
type Forma = { forma: string; delTerritorio: boolean }
type Hecha = { escrituraId: string; spanish: string; forma: string; pagina: string; deshecha?: boolean }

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

  const guardar = useCallback(async () => {
    if (!ficha || !forma.trim() || guardando) return
    setGuardando(true)
    setError("")
    try {
      const r = await pedir<{ id: string }>(`/api/admin/fichas/${ficha.id}/escrituras`, {
        method: "POST",
        body: JSON.stringify({ forma: forma.trim(), territorioId, fuenteId, referencia: pagina.trim() ? `Pág ${pagina.trim().replace(/^p(á|a)g\.?\s*/i, "")}` : "", aportante }),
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
            <label className="text-xs text-muted-foreground" htmlFor="c-esp">
              Español
            </label>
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
              }}
              onKeyDown={teclas(fichas, (i) => elegirFicha(fichas[i]!), () => fichas[0] && elegirFicha(fichas[0]))}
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
            {qEsp.trim() && !ficha && fichas.length === 0 && (
              <p className="mt-1 text-xs text-muted-foreground">No hay ficha con ese español. Créala primero en Palabras (con la forma de Kwẽe Zi&apos;j).</p>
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
              disabled={!ficha}
              onFocus={() => setFoco("forma")}
              onChange={(e) => setForma(e.target.value)}
              onKeyDown={teclas(formas, (i) => setForma(formas[i]!.forma) , () => void guardar())}
              placeholder={ficha ? `Kwẽe Zi'j: ${ficha.nasaYuwe}` : "Elige primero la palabra"}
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
            <Button onClick={() => void guardar()} disabled={!ficha || !forma.trim() || guardando}>
              Guardar ↵
            </Button>
          </div>
        </div>
        {ficha && ya.length > 0 && (
          <p className="mt-2 text-xs text-amber-700">
            Esta ficha ya tiene en {nombreTerr}: {ya.map((x) => x.forma).join(", ")}. Si guardas, queda como otra forma.
          </p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Flechas ↑↓ para elegir, Enter para aceptar. Con la sugerencia de forma abierta, Enter la toma; Enter otra vez guarda.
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
                {!h.deshecha && (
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
