"use client"

import { useCallback, useEffect, useState } from "react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { fecha, pedir } from "@/components/revision/textos"

type Rep = { id: string; nombre: string | null; email: string | null; elegidoPor: string | null; desde: string; hasta: string | null; vigente: boolean }
type Terr = { id: string; nombre: string; corto: string; porcentajeAprobacion: number; minimoVotos: number; representantes: Rep[] }

/**
 * /admin/representantes — Registrar a las personas que cada territorio eligió
 * para votar las fichas. El sistema no elige: solo anota lo que decidió la
 * comunidad (asamblea, cabildo…). Terminar un mandato no borra el historial.
 */
export default function RepresentantesPage() {
  const [terrs, setTerrs] = useState<Terr[] | null>(null)
  const [error, setError] = useState("")
  const [form, setForm] = useState<Record<string, { email: string; elegidoPor: string }>>({})

  const cargar = useCallback(async () => {
    try {
      setTerrs((await pedir<{ territorios: Terr[] }>("/api/admin/representantes")).territorios)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])
  useEffect(() => void cargar(), [cargar])

  async function agregar(territorioId: string) {
    const f = form[territorioId]
    if (!f?.email) return
    setError("")
    try {
      await pedir("/api/admin/representantes", { method: "POST", body: JSON.stringify({ territorioId, ...f }) })
      setForm({ ...form, [territorioId]: { email: "", elegidoPor: f.elegidoPor } })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function terminar(id: string) {
    setError("")
    try {
      await pedir(`/api/admin/representantes/${id}`, { method: "PATCH", body: JSON.stringify({ terminar: true }) })
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Representantes por territorio"
        description="Personas elegidas por la comunidad para aprobar las fichas. Cada cambio necesita el 75 % de los votos y al menos el mínimo de votos del territorio."
      />
      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
      {!terrs ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {terrs.map((t) => {
            const vigentes = t.representantes.filter((r) => r.vigente)
            const f = form[t.id] ?? { email: "", elegidoPor: "" }
            return (
              <section key={t.id} className="rounded-lg border p-4 space-y-3">
                <div>
                  <h2 className="font-semibold">{t.nombre}</h2>
                  <p className="text-xs text-muted-foreground">
                    {vigentes.length} {vigentes.length === 1 ? "representante vigente" : "representantes vigentes"} · se aprueba con {t.porcentajeAprobacion} % y mínimo {t.minimoVotos} votos
                    {vigentes.length < t.minimoVotos && " · aún no hay suficientes para aprobar"}
                  </p>
                </div>
                <ul className="space-y-1 text-sm">
                  {t.representantes.map((r) => (
                    <li key={r.id} className={`flex items-center justify-between gap-2 ${r.vigente ? "" : "opacity-50"}`}>
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{r.nombre || r.email}</span>
                        <span className="text-muted-foreground"> · desde {fecha(r.desde)}{r.hasta ? ` hasta ${fecha(r.hasta)}` : ""}{r.elegidoPor ? ` · ${r.elegidoPor}` : ""}</span>
                      </span>
                      {r.vigente ? (
                        <Button size="sm" variant="ghost" onClick={() => terminar(r.id)}>Terminar mandato</Button>
                      ) : (
                        <Badge variant="outline">Terminado</Badge>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-2">
                  <Input
                    className="flex-1 min-w-40"
                    placeholder="Correo de su cuenta"
                    type="email"
                    value={f.email}
                    onChange={(e) => setForm({ ...form, [t.id]: { ...f, email: e.target.value } })}
                  />
                  <Input
                    className="flex-1 min-w-32"
                    placeholder="Elegido por (asamblea…)"
                    value={f.elegidoPor}
                    onChange={(e) => setForm({ ...form, [t.id]: { ...f, elegidoPor: e.target.value } })}
                  />
                  <Button size="sm" onClick={() => agregar(t.id)}>Agregar</Button>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
