"use client"

import { useCallback, useEffect, useState } from "react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

type Obra = {
  id: string
  codigo: string
  nombre: string
  autor: string | null
  anio: number | null
  url: string | null
  territorioId: string | null
  clase: string | null
  notas: string | null
  palabras: number
}
type Plan = { aplicado: boolean; obras: { obra: string; nueva: boolean; palabras: number }[] }

const VACIA = { nombre: "", autor: "", anio: "", url: "", territorioId: "", clase: "", notas: "" }
const CLASES = [
  ["libro", "Libro"],
  ["cartilla", "Cartilla"],
  ["sitio", "Sitio web"],
  ["documento", "Documento"],
  ["otro", "Otro"],
] as const

/**
 * /admin/fuentes — catálogo de obras consultadas (S02-01, S02-02…). Cada obra
 * se registra una vez; al cargar una palabra se elige la obra y solo se
 * escribe la página.
 */
export default function FuentesAdminPage() {
  const [obras, setObras] = useState<Obra[]>([])
  const [terrs, setTerrs] = useState<{ id: string; nombre: string }[]>([])
  const [form, setForm] = useState<typeof VACIA>(VACIA)
  const [editando, setEditando] = useState<string | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(() => {
    pedir<{ obras: Obra[] }>("/api/admin/fuentes/obras").then((r) => setObras(r.obras)).catch((e) => setMsg(e.message))
  }, [])
  useEffect(() => {
    cargar()
    pedir<{ territorios: { id: string; nombre: string }[] }>("/api/territorios?todos=1").then((r) => setTerrs(r.territorios)).catch(() => {})
  }, [cargar])

  const guardar = async () => {
    setOcupado(true)
    setMsg(null)
    try {
      const body = JSON.stringify({ ...form, anio: form.anio ? Number(form.anio) : null })
      if (editando) await pedir(`/api/admin/fuentes/obras/${editando}`, { method: "PATCH", body })
      else await pedir("/api/admin/fuentes/obras", { method: "POST", body })
      setMsg(editando ? "Obra actualizada." : "Obra registrada.")
      setForm(VACIA)
      setEditando(null)
      cargar()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }

  const editar = (o: Obra) => {
    setEditando(o.id)
    setForm({
      nombre: o.nombre,
      autor: o.autor ?? "",
      anio: o.anio ? String(o.anio) : "",
      url: o.url ?? "",
      territorioId: o.territorioId ?? "",
      clase: o.clase ?? "",
      notas: o.notas ?? "",
    })
  }

  const agrupar = async (aplicar: boolean) => {
    setOcupado(true)
    setMsg(null)
    try {
      const r = await pedir<Plan>("/api/admin/fuentes/obras/migrar", { method: "POST", body: JSON.stringify({ aplicar }) })
      setPlan(r)
      if (aplicar) {
        setMsg("Referencias agrupadas en el catálogo.")
        cargar()
      }
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Fuentes y obras"
        description="Registra cada cartilla, libro o sitio una sola vez. Al cargar una palabra se elige la obra y solo se escribe la página o el enlace exacto."
      />
      {msg && <p role="status" className="text-sm">{msg}</p>}

      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="font-semibold">{editando ? "Editar obra" : "Registrar una obra"}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input aria-label="Título" placeholder="Título (p. ej. Diccionario Nasa Yuwe – Castellano)" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <Input aria-label="Autor" placeholder="Autor o institución" value={form.autor} onChange={(e) => setForm({ ...form, autor: e.target.value })} />
          <Input aria-label="Año" placeholder="Año" inputMode="numeric" value={form.anio} onChange={(e) => setForm({ ...form, anio: e.target.value })} />
          <Input aria-label="Enlace" placeholder="Enlace (si es un sitio web)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <select aria-label="Clase" className="h-9 rounded-md border bg-background px-2 text-sm" value={form.clase} onChange={(e) => setForm({ ...form, clase: e.target.value })}>
            <option value="">Clase de obra…</option>
            {CLASES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select aria-label="Territorio" className="h-9 rounded-md border bg-background px-2 text-sm" value={form.territorioId} onChange={(e) => setForm({ ...form, territorioId: e.target.value })}>
            <option value="">Territorio (opcional)</option>
            {terrs.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
          <Input aria-label="Notas" className="sm:col-span-2" placeholder="Notas (editorial, permisos…)" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} />
        </div>
        <div className="flex gap-2">
          <Button onClick={guardar} disabled={ocupado || form.nombre.trim().length < 3}>{editando ? "Guardar cambios" : "Registrar"}</Button>
          {editando && <Button variant="outline" onClick={() => { setEditando(null); setForm(VACIA) }}>Cancelar</Button>}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Catálogo ({obras.length})</h2>
        {obras.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay obras registradas.</p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {obras.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-2 p-3 text-sm">
                <span className="font-mono text-xs text-muted-foreground">{o.codigo}</span>
                <span className="font-medium">{o.nombre}{o.anio ? ` (${o.anio})` : ""}</span>
                {o.autor && <span className="text-muted-foreground">· {o.autor}</span>}
                <span className="text-muted-foreground">· {o.palabras} palabras</span>
                <Button size="sm" variant="ghost" className="ml-auto" onClick={() => editar(o)}>Editar</Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="font-semibold">Agrupar referencias antiguas</h2>
        <p className="text-sm text-muted-foreground">
          Las palabras recopiladas antes del catálogo guardan la obra y la página escritas a mano. Esto las agrupa por
          obra: la obra pasa al catálogo y en cada palabra queda solo la página. Primero revisa el plan.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => agrupar(false)} disabled={ocupado}>Ver el plan</Button>
          {plan && !plan.aplicado && plan.obras.length > 0 && (
            <Button onClick={() => agrupar(true)} disabled={ocupado}>Agrupar ahora</Button>
          )}
        </div>
        {plan && (
          <ul className="list-disc pl-5 text-sm">
            {plan.obras.length === 0 && <li>No hay referencias por agrupar.</li>}
            {plan.obras.map((o) => (
              <li key={o.obra}>
                {o.obra} — {o.palabras} palabras {o.nueva ? "(obra nueva)" : "(ya está en el catálogo)"}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
