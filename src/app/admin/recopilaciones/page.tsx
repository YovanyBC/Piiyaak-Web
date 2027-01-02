"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { pedir } from "@/components/revision/textos"
import { claveBusqueda } from "@/lib/nasa-yuwe/normaliza"
import type { EntradaVista } from "@/lib/fichas/recopilaciones"

const RESULTADO: Record<EntradaVista["resultado"], string> = {
  IGUAL: "Igual",
  MARCA: "Cambia una marca",
  OTRA_FORMA: "Otra forma",
  OTRO_ESPANOL: "Otro español",
  NUEVA: "No está en PIIYAAK",
  SIN_ESPANOL: "Sin español",
}
const DECISION: [string, string][] = [
  ["VARIANTE", "Agregar variante"],
  ["FICHA", "Crear ficha"],
  ["CORREGIR", "Corregir"],
  ["NO", "No agregar"],
  ["PREGUNTAR", "Preguntar"],
]
const CATEGORIAS = ["sustantivo", "verbo", "adjetivo", "adverbio", "numeral", "interrogativo", "expresion"]
const PROPUESTAS = "propuestas-wila"
const POR_PAGINA = 50
const campo = "min-h-10 rounded-md border border-input bg-background px-2 text-sm"

/** /admin/recopilaciones — palabras de otras fuentes, al lado de lo que ya tiene PIIYAAK. Solo las ve el equipo. */
export default function RecopilacionesPage() {
  const [lista, setLista] = useState<{ id: string; nombre: string }[]>([])
  const [cual, setCual] = useState(PROPUESTAS)
  const [entradas, setEntradas] = useState<EntradaVista[] | null>(null)
  const [error, setError] = useState("")
  const [q, setQ] = useState("")
  const [res, setRes] = useState("")
  const [dec, setDec] = useState("")
  const [pagina, setPagina] = useState(0)
  const [tema, setTema] = useState("")
  const [ocupada, setOcupada] = useState("")
  const propuestas = cual === PROPUESTAS
  /** Lo último que se está guardando: aprobar espera a que termine. */
  const guardando = useRef<Promise<unknown>>(Promise.resolve())

  useEffect(() => {
    let vivo = true
    pedir<{ recopilaciones: { id: string; nombre: string }[]; entradas: EntradaVista[] }>(`/api/admin/recopilaciones?r=${cual}`)
      .then((r) => {
        if (!vivo) return
        setLista(r.recopilaciones)
        setEntradas(r.entradas)
        setError("")
      })
      .catch((e: Error) => vivo && setError(e.message))
    return () => {
      vivo = false
    }
  }, [cual])

  const k = claveBusqueda(q)
  const filtradas = useMemo(
    () =>
      (entradas ?? []).filter(
        (e) =>
          (!res || e.resultado === res) &&
          (!tema || e.tema === tema) &&
          (!dec || (dec === "SIN" ? !e.decision : e.decision === dec)) &&
          (!k || claveBusqueda(`${e.forma} ${e.espanol}`).includes(k))
      ),
    [entradas, res, tema, dec, k]
  )
  const cuenta = useMemo(() => {
    const c: Record<string, number> = {}
    for (const e of entradas ?? []) c[e.resultado] = (c[e.resultado] ?? 0) + 1
    return c
  }, [entradas])
  const temas = useMemo(() => [...new Set((entradas ?? []).map((e) => e.tema).filter((t): t is string => !!t))], [entradas])
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)

  async function guardar(e: EntradaVista, cambio: Partial<Pick<EntradaVista, "decision" | "nota" | "forma" | "espanol" | "categoria" | "fotoUrl">>) {
    const antes = e
    const poner = (x: Partial<EntradaVista>) => setEntradas((l) => l?.map((y) => (y.id === e.id ? { ...y, ...x } : y)) ?? l)
    poner(cambio)
    try {
      const envio = pedir(`/api/admin/recopilaciones/${e.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambio) })
      guardando.current = Promise.all([guardando.current, envio.then(() => true, () => false)]).then(([, bien]) => bien)
      await envio
      setError("")
    } catch (x) {
      poner({ decision: antes.decision, nota: antes.nota, forma: antes.forma, espanol: antes.espanol, categoria: antes.categoria, fotoUrl: antes.fotoUrl })
      setError((x as Error).message)
    }
  }

  async function subirDibujo(e: EntradaVista, archivo: File) {
    setOcupada(e.id)
    try {
      const fd = new FormData()
      fd.append("file", archivo)
      const r = await fetch("/api/admin/upload-image", { method: "POST", body: fd })
      const d = (await r.json().catch(() => ({}))) as { url?: string; message?: string }
      if (!r.ok || !d.url) throw new Error(d.message || "No se pudo subir el dibujo")
      await guardar(e, { fotoUrl: d.url })
    } catch (x) {
      setError(`${e.forma}: ${(x as Error).message}`)
    } finally {
      setOcupada("")
    }
  }

  async function aprobar(e: EntradaVista) {
    setOcupada(e.id)
    try {
      // Si la corrección no se guardó, no se aprueba la forma vieja.
      if ((await guardando.current) === false) return
      const r = await pedir<{ fichaId: string }>(`/api/admin/recopilaciones/${e.id}/aprobar`, { method: "POST" })
      setEntradas((l) => l?.map((y) => (y.id === e.id ? { ...y, fichaId: r.fichaId, decision: "FICHA" } : y)) ?? l)
      setError("")
    } catch (x) {
      setError(`${e.forma}: ${(x as Error).message}`)
    } finally {
      setOcupada("")
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Palabras por revisar" description={propuestas ? "Corrige la forma, el español o la categoría y pulsa Aprobar para crear la ficha." : "Palabras de otras fuentes junto a las de PIIYAAK. Solo las ve el equipo; marcar una decisión no cambia ninguna ficha."} />
      <div className="flex flex-wrap gap-2">
        <select aria-label="Recopilación" className={campo} value={cual} onChange={(e) => { setEntradas(null); setPagina(0); setTema(""); setRes(""); setDec(""); setCual(e.target.value) }}>
          {(lista.length ? lista : [{ id: cual, nombre: "Cargando…" }]).map((r) => (
            <option key={r.id} value={r.id}>{r.nombre}</option>
          ))}
        </select>
        <input aria-label="Buscar" className={campo} placeholder="Buscar…" value={q} onChange={(e) => { setQ(e.target.value); setPagina(0) }} />
        {temas.length > 1 && (
          <select aria-label="Grupo" className={campo} value={tema} onChange={(e) => { setTema(e.target.value); setPagina(0) }}>
            <option value="">Todos los grupos</option>
            {temas.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}
        <select aria-label="Comparación" className={campo} value={res} onChange={(e) => { setRes(e.target.value); setPagina(0) }}>
          <option value="">Todas ({entradas?.length ?? 0})</option>
          {Object.entries(RESULTADO).map(([id, n]) => (
            <option key={id} value={id}>{`${n} (${cuenta[id] ?? 0})`}</option>
          ))}
        </select>
        <select aria-label="Decisión" className={campo} value={dec} onChange={(e) => { setDec(e.target.value); setPagina(0) }}>
          <option value="">Con o sin decisión</option>
          <option value="SIN">Sin decidir</option>
          {DECISION.map(([id, n]) => (
            <option key={id} value={id}>{n}</option>
          ))}
        </select>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!entradas && !error && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {entradas && filtradas.length === 0 && <p className="text-sm text-muted-foreground">No hay palabras para mostrar.</p>}
      <ul className="divide-y divide-border rounded-lg border border-border">
        {filtradas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA).map((e) => (
          <li key={e.id} className={`grid gap-3 p-3 ${propuestas ? "md:grid-cols-[7rem_1fr_1fr_14rem]" : "md:grid-cols-[1fr_1fr_14rem]"}`}>
            {propuestas && <Dibujo e={e} ocupada={ocupada !== ""} subir={subirDibujo} />}
            <div>
              {propuestas && !e.fichaId ? (
                <Editable e={e} guardar={guardar} />
              ) : (
                <>
                  <p lang="pbb" className="font-semibold text-primary">{e.forma}</p>
                  <p className="text-sm">{e.espanol}</p>
                </>
              )}
              {e.ejemplo && <p className="mt-1 text-sm text-muted-foreground">{e.ejemplo}</p>}
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                {[e.tema, e.referencia].filter(Boolean).join(" · ")}
                {e.audioUrl && <a className="underline" href={e.audioUrl} target="_blank" rel="noreferrer">Audio</a>}
                {!propuestas && e.fotoUrl && <a className="underline" href={e.fotoUrl} target="_blank" rel="noreferrer">Foto</a>}
                {e.dudosa && <span className="font-medium text-destructive">Revisar la escritura en el libro</span>}
              </p>
            </div>
            <div className="text-sm">
              <p className="text-xs font-medium text-muted-foreground">{RESULTADO[e.resultado]}</p>
              {e.fichas.map((f) => (
                <p key={f.id} className="mt-1">
                  <Link className="underline underline-offset-2" href={`/palabra/${f.id}`} target="_blank">{f.espanol}</Link>
                  <span className="text-muted-foreground">{": "}{f.formas.map((x) => `${x.forma}${x.territorio ? ` (${x.territorio})` : ""}`).join(", ")}</span>
                </p>
              ))}
            </div>
            <div className="space-y-2">
              {propuestas &&
                (e.fichaId ? (
                  <p className="text-sm font-medium">
                    {"Aprobada. "}
                    <Link className="underline underline-offset-2" href={`/palabra/${e.fichaId}`} target="_blank">Ver ficha</Link>
                  </p>
                ) : (
                  <Button className="w-full" disabled={ocupada !== ""} onClick={() => void aprobar(e)}>{ocupada === e.id ? "Creando…" : "Aprobar"}</Button>
                ))}
              {!e.fichaId && <select aria-label={`Decisión para ${e.forma}`} className={`${campo} w-full`} value={e.decision ?? ""} onChange={(x) => void guardar(e, { decision: x.target.value || null })}>
                <option value="">Sin decidir</option>
                {DECISION.filter(([id]) => !propuestas || id === "NO" || id === "PREGUNTAR").map(([id, n]) => (
                  <option key={id} value={id}>{n}</option>
                ))}
              </select>}
              <input
                aria-label={`Nota para ${e.forma}`}
                className={`${campo} w-full`}
                placeholder="Nota"
                defaultValue={e.nota ?? ""}
                onBlur={(x) => x.target.value.trim() !== (e.nota ?? "") && void guardar(e, { nota: x.target.value.trim() || null })}
              />
            </div>
          </li>
        ))}
      </ul>
      {paginas > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <Button variant="outline" disabled={actual === 0} onClick={() => setPagina(actual - 1)}>Anterior</Button>
          <span>{`${actual + 1} de ${paginas}`}</span>
          <Button variant="outline" disabled={actual >= paginas - 1} onClick={() => setPagina(actual + 1)}>Siguiente</Button>
        </div>
      )}
    </div>
  )
}

/** El dibujo de la propuesta: pasa a la ficha al aprobarla. */
function Dibujo({ e, ocupada, subir }: { e: EntradaVista; ocupada: boolean; subir: (e: EntradaVista, f: File) => Promise<void> }) {
  if (e.fichaId && !e.fotoUrl) return <div className="hidden md:block" />
  return (
    <div className="w-28 space-y-1">
      {e.fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.fotoUrl} alt={`Dibujo de ${e.espanol}`} loading="lazy" className="aspect-square w-full rounded-md bg-crema object-contain" />
      ) : (
        <div className="flex aspect-square w-full items-center justify-center rounded-md border border-dashed border-input text-center text-xs text-muted-foreground">Sin dibujo</div>
      )}
      {!e.fichaId && (
        <label className="flex min-h-10 cursor-pointer items-center justify-center text-xs underline underline-offset-2 focus-within:outline-2">
          {e.fotoUrl ? "Cambiar dibujo" : "Poner dibujo"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={ocupada}
            aria-label={`Dibujo para ${e.forma}`}
            onChange={(x) => {
              const f = x.target.files?.[0]
              x.target.value = ""
              if (f) void subir(e, f)
            }}
          />
        </label>
      )}
    </div>
  )
}

/** La propuesta, lista para corregir. Se guarda al salir de cada casilla. */
function Editable({ e, guardar }: { e: EntradaVista; guardar: (e: EntradaVista, c: Partial<Pick<EntradaVista, "forma" | "espanol" | "categoria">>) => Promise<void> }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <input
        key={`f${e.forma}`}
        lang="pbb"
        aria-label={`Forma de ${e.espanol}`}
        className={`${campo} font-semibold text-primary`}
        defaultValue={e.forma}
        onBlur={(x) => x.target.value.trim() && x.target.value.trim() !== e.forma && void guardar(e, { forma: x.target.value.trim() })}
      />
      <input
        key={`e${e.espanol}`}
        aria-label={`Español de ${e.forma}`}
        className={campo}
        defaultValue={e.espanol}
        onBlur={(x) => x.target.value.trim() && x.target.value.trim() !== e.espanol && void guardar(e, { espanol: x.target.value.trim() })}
      />
      <select aria-label={`Categoría de ${e.forma}`} className={campo} value={e.categoria ?? ""} onChange={(x) => void guardar(e, { categoria: x.target.value || null })}>
        <option value="">Sin categoría</option>
        {[...new Set([...CATEGORIAS, ...(e.categoria ? [e.categoria] : [])])].map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      {e.otraForma && e.otraForma !== e.forma && (
        <button type="button" className="min-h-10 text-left text-sm underline underline-offset-2" onClick={() => void guardar(e, { forma: e.otraForma! })}>
          {"Usar "}
          <span lang="pbb" className="font-semibold">{e.otraForma}</span>
        </button>
      )}
    </div>
  )
}
