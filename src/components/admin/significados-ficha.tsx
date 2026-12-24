"use client"

import { useCallback, useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { X, Merge } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

type Sig = { id: string; texto: string; nota: string | null }
type Palabra = { id: string; spanish: string; nasaYuwe: string; status: string; audioUrl: string | null; illustrationUrl: string | null }

/**
 * Otros significados en español de la ficha (yuwe: boca, lengua, tema…) y,
 * para el admin, unir aquí otra ficha que es la misma palabra.
 */
export function SignificadosFicha({ fichaId, espanol, nasa, onCambio }: { fichaId: string; espanol: string; nasa: string; onCambio: () => void }) {
  const { data } = useSession()
  const esAdmin = (data?.user as { role?: string } | undefined)?.role === "admin"
  const [lista, setLista] = useState<Sig[]>([])
  const [texto, setTexto] = useState("")
  const [nota, setNota] = useState("")
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [q, setQ] = useState(nasa)
  const [res, setRes] = useState<Palabra[]>([])
  const [elegida, setElegida] = useState<Palabra | null>(null)

  const cargar = useCallback(async () => {
    const d = await pedir<{ significados: Sig[] }>(`/api/admin/fichas/${fichaId}/significados`).catch(() => ({ significados: [] }))
    setLista(d.significados)
  }, [fichaId])
  useEffect(() => void cargar(), [cargar])

  const agregar = async () => {
    setMsg(null)
    try {
      await pedir(`/api/admin/fichas/${fichaId}/significados`, { method: "POST", body: JSON.stringify({ texto, nota }) })
      setTexto("")
      setNota("")
      setMsg({ ok: true, t: "Significado agregado (sin validar)." })
      await cargar()
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
  }
  const quitar = async (s: Sig) => {
    if (!confirm(`¿Quitar el significado «${s.texto}»? Queda en el historial.`)) return
    await pedir(`/api/admin/significados/${s.id}`, { method: "DELETE" }).catch((e) => setMsg({ ok: false, t: (e as Error).message }))
    await cargar()
  }
  const buscar = async () => {
    const j = await pedir<{ words: Palabra[] }>(`/api/admin/words?pageSize=20&search=${encodeURIComponent(q)}`).catch(() => ({ words: [] }))
    setRes(j.words.filter((w) => w.id !== fichaId && w.status !== "ARCHIVED"))
  }
  const unir = async () => {
    if (!elegida) return
    if (!confirm(`Unir «${elegida.spanish} · ${elegida.nasaYuwe}» dentro de «${espanol} · ${nasa}».\n\n«${elegida.spanish}» pasa a ser un significado de esta ficha; sus formas, audios, ilustración y temas se traen aquí, y la otra ficha queda archivada (no se borra nada).\n\n¿Continuar?`)) return
    setMsg(null)
    try {
      const r = await pedir<{ movido: string[] }>(`/api/admin/fichas/${fichaId}/unir`, { method: "POST", body: JSON.stringify({ origenId: elegida.id }) })
      setMsg({ ok: true, t: `Unida. Se trajo: ${r.movido.join(", ") || "nada nuevo"}.` })
      setElegida(null)
      setRes([])
      await cargar()
      onCambio()
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
  }

  return (
    <section className="space-y-3 rounded-lg border p-3">
      <div>
        <p className="font-medium">Significados en español</p>
        <p className="text-xs text-muted-foreground">
          Principal: <b>{espanol}</b>. Agrega los demás sentidos a medida que aparezcan ejemplos (p. ej. yuwe: lengua, idioma, tema). Se
          encuentran en el buscador y se muestran en la ficha.
        </p>
      </div>
      {lista.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {lista.map((s) => (
            <li key={s.id} className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm" title={s.nota ?? undefined}>
              {s.texto}
              <button type="button" aria-label={`Quitar ${s.texto}`} onClick={() => quitar(s)} className="text-muted-foreground hover:text-destructive">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input placeholder="Otro significado (p. ej. aprendizaje)" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Input placeholder="Nota o ejemplo (opcional)" value={nota} onChange={(e) => setNota(e.target.value)} />
        <Button size="sm" disabled={!texto.trim()} onClick={agregar}>Agregar</Button>
      </div>

      {esAdmin && (
        <details className="rounded-md border border-dashed p-2">
          <summary className="cursor-pointer text-sm font-medium">
            <Merge className="mr-1 inline h-4 w-4" aria-hidden />Unir otra ficha aquí (misma palabra registrada aparte)
          </summary>
          <div className="mt-2 space-y-2">
            <div className="flex gap-2">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en español o Nasa Yuwe" onKeyDown={(e) => e.key === "Enter" && void buscar()} />
              <Button size="sm" variant="outline" onClick={buscar}>Buscar</Button>
            </div>
            {res.length > 0 && (
              <ul className="max-h-48 space-y-1 overflow-auto text-sm">
                {res.map((w) => (
                  <li key={w.id}>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="unir" checked={elegida?.id === w.id} onChange={() => setElegida(w)} />
                      <span lang="pbb" className="font-medium">{w.nasaYuwe}</span> · {w.spanish}
                      <span className="text-xs text-muted-foreground">{w.audioUrl ? "con audio" : ""}{w.illustrationUrl ? " · con dibujo" : ""}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <Button size="sm" variant="secondary" disabled={!elegida} onClick={unir}>Unir aquí</Button>
          </div>
        </details>
      )}
      {msg && <p className={`text-sm ${msg.ok ? "text-emerald-700" : "text-destructive"}`}>{msg.t}</p>}
    </section>
  )
}
