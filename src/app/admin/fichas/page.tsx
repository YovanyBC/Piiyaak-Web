"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Download, Plus, Volume2, X } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { pedir } from "@/components/revision/textos"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getCategoryDisplay } from "@/components/word-detail"
import { CATEGORIAS_CONOCIDAS } from "@/lib/categorias"
import { aCsv, categoriasDe, contarVacios, filtrarTabla, type FilaTabla } from "@/lib/fichas/tabla-territorios"

type Terr = { id: string; nombre: string; corto?: string; publico?: boolean }
type Fuente = { id: string; codigo: string; corto: string; nombre?: string; anio?: number | null }
type Estado = "" | "falta" | "tiene" | "sinAudio"

const POR_PAGINA = 50
const AUTO = "auto"
const campo = "h-9 w-full rounded-md border bg-background px-2 text-sm"
const nombreDe = (t: Terr) => t.corto || t.nombre

/** /admin/fichas — cada concepto con su forma en cada territorio: ver qué falta y completarlo. */
export default function FichasAdminPage() {
  const [filas, setFilas] = useState<FilaTabla[] | null>(null)
  const [terrs, setTerrs] = useState<Terr[]>([])
  const [fuentes, setFuentes] = useState<Fuente[]>([])
  const [q, setQ] = useState("")
  const [categoria, setCategoria] = useState("")
  const [estado, setEstado] = useState<Record<string, Estado>>({})
  const [ocultos, setOcultos] = useState(false)
  const [pagina, setPagina] = useState(0)
  const [fuente, setFuente] = useState(AUTO)
  const [pag, setPag] = useState("")
  const [error, setError] = useState("")
  /** Filas completadas en esta visita: no desaparecen del filtro hasta cambiarlo. */
  const [recientes, setRecientes] = useState<Set<string>>(new Set())
  const tabla = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([
      pedir<{ filas: FilaTabla[] }>("/api/admin/fichas/tabla"),
      pedir<{ territorios: Terr[] }>("/api/territorios?todos=1"),
    ])
      .then(([a, b]) => {
        setFilas(a.filas)
        setTerrs(b.territorios)
      })
      .catch((e: Error) => setError(e.message))
    pedir<{ fuentes: Fuente[] }>("/api/admin/fichas/fuentes").then((r) => setFuentes(r.fuentes)).catch(() => {})
  }, [])

  const columnas = useMemo(() => terrs.filter((t) => ocultos || t.publico !== false), [terrs, ocultos])
  const con = (v: Estado) => columnas.filter((t) => estado[t.id] === v).map((t) => t.id)
  const vistas = useMemo(() => {
    if (!filas) return []
    const de = (v: Estado) => columnas.filter((t) => estado[t.id] === v).map((t) => t.id)
    const base = { q, categoria }
    const ok = new Set(
      de("sinAudio")
        .reduce((l, t) => filtrarTabla(l, { sinAudio: t }), filtrarTabla(filas, { ...base, falta: de("falta"), tiene: de("tiene") }))
        .map((f) => f.id)
    )
    return filas.filter((f) => ok.has(f.id) || recientes.has(f.id))
  }, [filas, q, categoria, estado, columnas, recientes])
  const vacios = useMemo(() => contarVacios(filas ?? [], columnas.map((t) => t.id)), [filas, columnas])
  const categorias = useMemo(
    () => [...new Set([...CATEGORIAS_CONOCIDAS, ...(filas ?? []).flatMap((f) => categoriasDe(f.categoria))])],
    [filas]
  )

  const filtrar = (cambio: () => void) => {
    cambio()
    setPagina(0)
    setRecientes(new Set())
  }
  const paginas = Math.max(1, Math.ceil(vistas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)

  const cambiarFila = useCallback((id: string, f: (x: FilaTabla) => FilaTabla) => setFilas((l) => l && l.map((x) => (x.id === id ? f(x) : x))), [])

  const agregar = async (fila: FilaTabla, terr: string, forma: string) => {
    setError("")
    const fuenteId = fuente === AUTO ? (terr === "wila" ? "fuente-s01" : "") : fuente
    const r = await pedir<{ id: string; principal?: boolean }>(`/api/admin/fichas/${fila.id}/escrituras`, {
      method: "POST",
      body: JSON.stringify({ forma, territorioId: terr, fuenteId, referencia: pag.trim() ? (/^\d+$/.test(pag.trim()) ? `Pág ${pag.trim()}` : pag.trim()) : "" }),
    })
    setRecientes((s) => new Set(s).add(fila.id))
    cambiarFila(fila.id, (x) => {
      const formas = r.principal
        ? Object.fromEntries(Object.entries(x.formas).map(([k, l]) => [k, l.map((e) => ({ ...e, principal: false }))]))
        : { ...x.formas }
      formas[terr] = [...(formas[terr] ?? []), { id: r.id, forma, audio: false, principal: !!r.principal }]
      return { ...x, formas }
    })
  }
  const quitar = async (fila: FilaTabla, terr: string, id: string) => {
    setError("")
    try {
      await pedir(`/api/admin/escrituras/${id}`, { method: "PATCH", body: JSON.stringify({ retirar: true }) })
      cambiarFila(fila.id, (x) => ({ ...x, formas: { ...x.formas, [terr]: (x.formas[terr] ?? []).filter((e) => e.id !== id) } }))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const ponerCategoria = async (fila: FilaTabla, c: string) => {
    setError("")
    try {
      await pedir(`/api/admin/words/${fila.id}`, { method: "PUT", body: JSON.stringify({ category: c }) })
      setRecientes((s) => new Set(s).add(fila.id))
      cambiarFila(fila.id, (x) => ({ ...x, categoria: c }))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  /** Tras guardar, pasa a la siguiente casilla vacía de la misma columna. */
  const siguiente = (terr: string, filaId: string) => {
    const l = [...(tabla.current?.querySelectorAll<HTMLInputElement>(`input[data-terr="${terr}"]`) ?? [])]
    const orden = vistas.map((f) => f.id)
    l.find((i) => orden.indexOf(i.dataset.fila!) > orden.indexOf(filaId))?.focus()
  }

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([aCsv(vistas, columnas.map((t) => ({ id: t.id, nombre: nombreDe(t) })), getCategoryDisplay)], { type: "text/csv;charset=utf-8" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "fichas-por-territorio.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <AdminPageHeader
        title="Fichas por territorio"
        description="Cada concepto con su forma en cada territorio. Escoge qué falta, escribe la forma en la casilla vacía y presiona Enter. Lo que agregas queda «sin validar»."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={descargar} disabled={!vistas.length}>
              <Download className="h-4 w-4" aria-hidden /> Descargar lista
            </Button>
            <Button size="sm" asChild>
              <Link href="/admin/carga">
                <Plus className="h-4 w-4" aria-hidden /> Concepto nuevo
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs sm:col-span-2">
          Buscar
          <Input className="mt-1" autoFocus placeholder="Español, Nasa Yuwe o código" value={q} onChange={(e) => filtrar(() => setQ(e.target.value))} />
        </label>
        <label className="text-xs">
          Categoría
          <select className={`mt-1 ${campo}`} value={categoria} onChange={(e) => filtrar(() => setCategoria(e.target.value))}>
            <option value="">Todas</option>
            <option value="-">Sin categoría</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {getCategoryDisplay(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={ocultos} onChange={(e) => filtrar(() => setOcultos(e.target.checked))} />
          Ver los demás territorios
        </label>
        {columnas.map((t) => (
          <label key={t.id} className="text-xs">
            {nombreDe(t)}
            <select className={`mt-1 ${campo}`} value={estado[t.id] ?? ""} onChange={(e) => filtrar(() => setEstado((s) => ({ ...s, [t.id]: e.target.value as Estado })))}>
              <option value="">Con y sin forma</option>
              <option value="falta">Falta la forma ({vacios[t.id] ?? 0})</option>
              <option value="tiene">Tiene forma</option>
              <option value="sinAudio">Tiene forma, sin audio</option>
            </select>
          </label>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="min-w-56 flex-1 text-xs sm:max-w-sm">
          Fuente de lo que agregas
          <select className={`mt-1 ${campo}`} value={fuente} onChange={(e) => setFuente(e.target.value)}>
            <option value={AUTO}>Automática (Kwẽe Zi&apos;j: conocimiento propio; otros: PIIYAAK)</option>
            {fuentes.map((f) => (
              <option key={f.id} value={f.id}>
                {f.codigo} · {f.nombre ?? f.corto}
                {f.anio ? ` (${f.anio})` : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="w-28 text-xs">
          Página
          <Input className="mt-1" value={pag} onChange={(e) => setPag(e.target.value)} placeholder="Opcional" />
        </label>
        <p className="ml-auto pb-2 text-sm text-muted-foreground" aria-live="polite">
          {filas ? `${vistas.length} de ${filas.length} conceptos` : "Cargando…"}
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div ref={tabla} className="mt-3 overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[46rem] text-sm">
          <thead className="bg-muted/60 text-left text-xs">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Español</th>
              <th scope="col" className="px-3 py-2 font-semibold">Categoría</th>
              {columnas.map((t) => (
                <th key={t.id} scope="col" className="px-3 py-2 font-semibold">
                  {nombreDe(t)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {vistas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA).map((f) => (
              <tr key={f.id} className="align-top hover:bg-muted/30">
                <th scope="row" className="px-3 py-2 text-left font-medium">
                  <Link href={`/admin/fichas/${f.id}`} className="underline-offset-2 hover:underline">
                    {f.spanish}
                  </Link>
                  {f.otras.length > 0 && <span className="block text-xs font-normal text-muted-foreground">{f.otras.join(", ")}</span>}
                </th>
                <td className="px-3 py-2">
                  {f.categoria ? (
                    categoriasDe(f.categoria).map(getCategoryDisplay).join(", ")
                  ) : (
                    <select aria-label={`Categoría de ${f.spanish}`} className="h-8 rounded-md border border-dashed bg-background px-1 text-xs" value="" onChange={(e) => e.target.value && ponerCategoria(f, e.target.value)}>
                      <option value="">Falta: escoger</option>
                      {CATEGORIAS_CONOCIDAS.map((c) => (
                        <option key={c} value={c}>
                          {getCategoryDisplay(c)}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                {columnas.map((t) => (
                  <Celda
                    key={t.id}
                    fila={f}
                    terr={t}
                    onAgregar={(forma) => agregar(f, t.id, forma)}
                    onQuitar={(id) => quitar(f, t.id, id)}
                    onSiguiente={() => siguiente(t.id, f.id)}
                  />
                ))}
              </tr>
            ))}
            {filas && !vistas.length && (
              <tr>
                <td colSpan={2 + columnas.length} className="px-3 py-8 text-center text-muted-foreground">
                  {con("falta").length ? "No falta ninguno con estos filtros." : "Ningún concepto coincide con estos filtros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-3 flex items-center justify-center gap-3 text-sm">
          <Button variant="outline" size="sm" disabled={actual === 0} onClick={() => setPagina(actual - 1)}>
            Anterior
          </Button>
          Página {actual + 1} de {paginas}
          <Button variant="outline" size="sm" disabled={actual >= paginas - 1} onClick={() => setPagina(actual + 1)}>
            Siguiente
          </Button>
        </nav>
      )}
    </>
  )
}

function Celda({
  fila,
  terr,
  onAgregar,
  onQuitar,
  onSiguiente,
}: {
  fila: FilaTabla
  terr: Terr
  onAgregar: (forma: string) => Promise<void>
  onQuitar: (id: string) => void
  onSiguiente: () => void
}) {
  const formas = fila.formas[terr.id] ?? []
  const [v, setV] = useState("")
  const [abierta, setAbierta] = useState(false)
  const [ocupada, setOcupada] = useState(false)
  const [aviso, setAviso] = useState("")
  /** Agregadas ahora: se pueden quitar si fue un error. */
  const [nuevas, setNuevas] = useState<string[]>([])

  const guardar = async () => {
    const forma = v.trim()
    if (!forma || ocupada) return
    if (formas.some((e) => e.forma.toLowerCase() === forma.toLowerCase())) return setAviso("Ya está")
    setOcupada(true)
    setAviso("")
    try {
      await onAgregar(forma)
      setNuevas((l) => [...l, forma])
      setV("")
      setAbierta(false)
      onSiguiente()
    } catch (e) {
      setAviso((e as Error).message)
    } finally {
      setOcupada(false)
    }
  }

  return (
    <td className={`px-3 py-2 ${formas.length ? "" : "bg-amber-50/70 dark:bg-amber-950/20"}`}>
      {formas.map((e) => (
        <span key={e.id} className="flex items-center gap-1">
          <span lang="pbb" className="font-semibold text-primary">
            {e.forma}
          </span>
          {e.audio && <Volume2 className="h-3.5 w-3.5 text-muted-foreground" aria-label="Con audio" />}
          {nuevas.includes(e.forma) && !e.principal && (
            <button type="button" className="rounded p-0.5 text-muted-foreground hover:text-destructive" aria-label={`Quitar ${e.forma}`} onClick={() => onQuitar(e.id)}>
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </span>
      ))}
      {formas.length === 0 || abierta ? (
        <Input
          lang="pbb"
          data-terr={formas.length ? undefined : terr.id}
          data-fila={fila.id}
          autoFocus={abierta}
          aria-label={`Forma de ${fila.spanish} en ${nombreDe(terr)}`}
          className="h-8 min-w-28"
          placeholder="Falta"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={v}
          readOnly={ocupada}
          onChange={(e) => {
            setV(e.target.value)
            setAviso("")
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              void guardar()
            } else if (e.key === "Escape") {
              setV("")
              setAbierta(false)
            }
          }}
        />
      ) : (
        <button type="button" className="text-xs text-muted-foreground underline-offset-2 hover:text-primary hover:underline" aria-label={`Agregar otra forma de ${fila.spanish} en ${nombreDe(terr)}`} onClick={() => setAbierta(true)}>
          + otra
        </button>
      )}
      {v.trim() && !ocupada && !aviso && <span className="mt-0.5 block text-xs text-muted-foreground">Enter para guardar</span>}
      {ocupada && <span className="mt-0.5 block text-xs text-muted-foreground">Guardando…</span>}
      {aviso && (
        <span role="alert" className="mt-0.5 block text-xs text-destructive">
          {aviso}
        </span>
      )}
    </td>
  )
}
