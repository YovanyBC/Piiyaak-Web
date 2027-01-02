"use client"

import { useEffect, useMemo, useState } from "react"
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
const POR_PAGINA = 50
const campo = "min-h-10 rounded-md border border-input bg-background px-2 text-sm"

/** /admin/recopilaciones — palabras de otras fuentes, al lado de lo que ya tiene PIIYAAK. Solo las ve el equipo. */
export default function RecopilacionesPage() {
  const [lista, setLista] = useState<{ id: string; nombre: string }[]>([])
  const [cual, setCual] = useState("kwesx-yuwe")
  const [entradas, setEntradas] = useState<EntradaVista[] | null>(null)
  const [error, setError] = useState("")
  const [q, setQ] = useState("")
  const [res, setRes] = useState("")
  const [dec, setDec] = useState("")
  const [pagina, setPagina] = useState(0)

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
          (!dec || (dec === "SIN" ? !e.decision : e.decision === dec)) &&
          (!k || claveBusqueda(`${e.forma} ${e.espanol}`).includes(k))
      ),
    [entradas, res, dec, k]
  )
  const cuenta = useMemo(() => {
    const c: Record<string, number> = {}
    for (const e of entradas ?? []) c[e.resultado] = (c[e.resultado] ?? 0) + 1
    return c
  }, [entradas])
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)

  async function guardar(e: EntradaVista, cambio: { decision?: string | null; nota?: string | null }) {
    const antes = e
    const poner = (x: Partial<EntradaVista>) => setEntradas((l) => l?.map((y) => (y.id === e.id ? { ...y, ...x } : y)) ?? l)
    poner(cambio)
    try {
      await pedir(`/api/admin/recopilaciones/${e.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambio) })
      setError("")
    } catch (x) {
      poner({ decision: antes.decision, nota: antes.nota })
      setError((x as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      <AdminPageHeader title="Palabras por revisar" description="Palabras de otras fuentes junto a las de PIIYAAK. Solo las ve el equipo; marcar una decisión no cambia ninguna ficha." />
      <div className="flex flex-wrap gap-2">
        <select aria-label="Recopilación" className={campo} value={cual} onChange={(e) => { setEntradas(null); setPagina(0); setCual(e.target.value) }}>
          {(lista.length ? lista : [{ id: cual, nombre: "Cargando…" }]).map((r) => (
            <option key={r.id} value={r.id}>{r.nombre}</option>
          ))}
        </select>
        <input aria-label="Buscar" className={campo} placeholder="Buscar…" value={q} onChange={(e) => { setQ(e.target.value); setPagina(0) }} />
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
          <li key={e.id} className="grid gap-3 p-3 md:grid-cols-[1fr_1fr_14rem]">
            <div>
              <p lang="pbb" className="font-semibold text-primary">{e.forma}</p>
              <p className="text-sm">{e.espanol}</p>
              {e.ejemplo && <p className="mt-1 text-sm text-muted-foreground">{e.ejemplo}</p>}
              <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                {[e.tema, e.referencia].filter(Boolean).join(" · ")}
                {e.audioUrl && <a className="underline" href={e.audioUrl} target="_blank" rel="noreferrer">Audio</a>}
                {e.fotoUrl && <a className="underline" href={e.fotoUrl} target="_blank" rel="noreferrer">Foto</a>}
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
              <select aria-label={`Decisión para ${e.forma}`} className={`${campo} w-full`} value={e.decision ?? ""} onChange={(x) => void guardar(e, { decision: x.target.value || null })}>
                <option value="">Sin decidir</option>
                {DECISION.map(([id, n]) => (
                  <option key={id} value={id}>{n}</option>
                ))}
              </select>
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
