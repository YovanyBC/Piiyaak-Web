"use client"

import { useCallback, useEffect, useState } from "react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { fecha, pedir } from "@/components/revision/textos"

type Rep = { id: string; nombre: string | null; email: string | null; elegidoPor: string | null; desde: string; hasta: string | null; vigente: boolean }
type Identidad = {
  nombreNasa: string | null
  nombreOficial: string | null
  otrosNombres: string[]
  notaNombre: string | null
  municipio: string | null
  departamento: string | null
  descripcion: string | null
  lugar: string | null
  lugarSub: string | null
  tituloDiccionario: string | null
  subtituloDiccionario: string | null
  descripcionDiccionario: string | null
  porcentajeAprobacion: number
  minimoVotos: number
}
type Terr = { id: string; nombre: string; corto: string; publico: boolean; identidad: Identidad; porcentajeAprobacion: number; minimoVotos: number; representantes: Rep[] }

/** Misma regla que lib/fichas/territorios.ts (nombresVisibles). */
function vistaPrevia(i: Record<string, string>, corto: string) {
  const principal = i.nombreNasa?.trim() || i.nombreOficial?.trim() || corto
  const segundo = i.nombreNasa?.trim() ? i.nombreOficial?.trim() || i.departamento?.trim() : i.departamento?.trim()
  return segundo && segundo !== principal ? `${principal} (${segundo})` : principal
}

/**
 * /admin/representantes — Registrar a las personas que cada territorio eligió
 * para votar las fichas. El sistema no elige: solo anota lo que decidió la
 * comunidad (asamblea, cabildo…). Terminar un mandato no borra el historial.
 */
export default function RepresentantesPage() {
  const [terrs, setTerrs] = useState<Terr[] | null>(null)
  const [error, setError] = useState("")
  const [form, setForm] = useState<Record<string, { email: string; elegidoPor: string }>>({})
  // Desde Usuarios → «Nombrar representante…»: el correo llega ya escrito.
  const [emailInicial] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get("email") ?? ""
    } catch {
      return ""
    }
  })
  const [editando, setEditando] = useState<string | null>(null)
  const [ident, setIdent] = useState<Record<string, string>>({})

  function abrirEdicion(t: Terr) {
    const i = t.identidad
    setIdent({
      nombreNasa: i.nombreNasa ?? "",
      nombreOficial: i.nombreOficial ?? "",
      otrosNombres: i.otrosNombres.join("; "),
      notaNombre: i.notaNombre ?? "",
      municipio: i.municipio ?? "",
      departamento: i.departamento ?? "",
      descripcion: i.descripcion ?? "",
      lugar: i.lugar ?? "",
      lugarSub: i.lugarSub ?? "",
      tituloDiccionario: i.tituloDiccionario ?? "",
      subtituloDiccionario: i.subtituloDiccionario ?? "",
      descripcionDiccionario: i.descripcionDiccionario ?? "",
      porcentajeAprobacion: String(i.porcentajeAprobacion ?? 75),
      minimoVotos: String(i.minimoVotos ?? 3),
    })
    setEditando(t.id)
  }

  async function guardarIdentidad(id: string) {
    setError("")
    try {
      await pedir(`/api/admin/territorios/${id}`, { method: "PATCH", body: JSON.stringify(ident) })
      setEditando(null)
      await cargar()
    } catch (e) {
      setError((e as Error).message)
    }
  }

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
        title="Territorios y representantes"
        description="«Mostrar en el sitio» decide qué territorios aparecen en el selector del diccionario y en la lista pública (los demás siguen guardando sus formas). Representantes: personas elegidas por la comunidad para aprobar las fichas. Cada cambio necesita el 75 % de los votos y al menos el mínimo de votos del territorio."
      />
      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}
      {!terrs ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {terrs.map((t) => {
            const vigentes = t.representantes.filter((r) => r.vigente)
            const f = form[t.id] ?? { email: emailInicial, elegidoPor: "" }
            return (
              <section key={t.id} className="rounded-lg border p-4 space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold">{t.nombre}</h2>
                    <label className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-xs" title="Si está apagado, no aparece en el selector del diccionario ni en la lista de territorios. Sus formas se conservan.">
                      <input
                        type="checkbox"
                        checked={t.publico}
                        onChange={async (e) => {
                          try {
                            await pedir(`/api/admin/territorios/${t.id}/visible`, { method: "PATCH", body: JSON.stringify({ publico: e.target.checked }) })
                            await cargar()
                          } catch (x) {
                            setError((x as Error).message)
                          }
                        }}
                      />
                      Mostrar en el sitio
                    </label>
                    <Button size="sm" variant="ghost" onClick={() => (editando === t.id ? setEditando(null) : abrirEdicion(t))}>
                      {editando === t.id ? "Cerrar" : "Editar nombres"}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {vigentes.length} {vigentes.length === 1 ? "representante vigente" : "representantes vigentes"} · se aprueba con {t.porcentajeAprobacion} % y mínimo {t.minimoVotos} votos
                    {vigentes.length < t.minimoVotos && " · aún no hay suficientes para aprobar"}
                  </p>
                </div>
                {editando === t.id && (
                  <div className="space-y-2 rounded-md bg-muted/40 p-3">
                    {[
                      ["nombreNasa", "Nombre en Nasa Yuwe", "Kwẽe Zi'j"],
                      ["nombreOficial", "Nombre oficial", "Resguardo Indígena de Huila"],
                      ["otrosNombres", "Otros nombres (separados por ;)", "Wila; Resguardo de Huila; Mesa de Caloto"],
                      ["municipio", "Municipio", ""],
                      ["departamento", "Departamento", ""],
                    ].map(([k, label, ej]) => (
                      <label key={k} className="block text-xs">
                        {label}
                        <Input value={ident[k!] ?? ""} placeholder={ej} onChange={(e) => setIdent({ ...ident, [k!]: e.target.value })} />
                      </label>
                    ))}
                    <p className="pt-2 text-xs font-semibold">Cuando alguien escoge este territorio en el diccionario</p>
                    {[
                      ["lugar", "Etiqueta de lugar", "Vxuu Beh Kiwe"],
                      ["lugarSub", "Debajo de la etiqueta", "Toribío, Cauca"],
                      ["tituloDiccionario", "Título del diccionario", "Ju'gthëwe'sx Pthüusenxi Yuwe ya'ja"],
                      ["subtituloDiccionario", "Subtítulo", "Diccionario de la lengua del pueblo Nasa"],
                    ].map(([k, label, ej]) => (
                      <label key={k} className="block text-xs">
                        {label}
                        <Input value={ident[k!] ?? ""} placeholder={ej} onChange={(e) => setIdent({ ...ident, [k!]: e.target.value })} />
                      </label>
                    ))}
                    <label className="block text-xs">
                      Descripción del diccionario
                      <Textarea rows={2} value={ident.descripcionDiccionario ?? ""} placeholder="Busca palabras, escucha a hablantes de este territorio…"
                        onChange={(e) => setIdent({ ...ident, descripcionDiccionario: e.target.value })} />
                    </label>
                    <p className="pt-2 text-xs font-semibold">Votación</p>
                    <div className="flex gap-2">
                      <label className="block text-xs">
                        % de votos a favor
                        <Input type="number" min={50} max={100} value={ident.porcentajeAprobacion ?? "75"} onChange={(e) => setIdent({ ...ident, porcentajeAprobacion: e.target.value })} />
                      </label>
                      <label className="block text-xs">
                        Mínimo de votos
                        <Input type="number" min={1} max={50} value={ident.minimoVotos ?? "3"} onChange={(e) => setIdent({ ...ident, minimoVotos: e.target.value })} />
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground">Para pruebas puedes bajar el mínimo (p. ej. 1). El autor nunca vota su propia propuesta.</p>
                    <label className="block text-xs">
                      Nota sobre el nombre
                      <Textarea rows={2} value={ident.notaNombre ?? ""} placeholder="En proceso de llamarse Territorio Ancestral…"
                        onChange={(e) => setIdent({ ...ident, notaNombre: e.target.value })} />
                    </label>
                    <label className="block text-xs">
                      Descripción para el público
                      <Textarea rows={3} value={ident.descripcion ?? ""} onChange={(e) => setIdent({ ...ident, descripcion: e.target.value })} />
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Se mostrará como: «{vistaPrevia(ident, t.corto)}»
                    </p>
                    <Button size="sm" onClick={() => guardarIdentidad(t.id)}>Guardar</Button>
                  </div>
                )}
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
