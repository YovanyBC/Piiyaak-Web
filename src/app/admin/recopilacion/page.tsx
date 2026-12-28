"use client"

import { useEffect, useState } from "react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { pedir } from "@/components/revision/textos"

type Candidata = { fichaId: string; nasaYuwe: string; spanish: string; motivo: string }
type Linea = {
  linea: number
  spanish: string
  forma: string
  referencia: string | null
  estado: string
  detalle?: string
  fichaId?: string
  candidatas: Candidata[]
}
type Fuente = { id: string; codigo: string; corto: string; nombre?: string; tipo?: string | null; anio?: number | null }

const ESTADO: Record<string, string> = {
  NUEVA: "Se agrega",
  YA_TIENE: "Ya tiene escritura de este territorio",
  SIN_FICHA: "Escoge la ficha",
  AMBIGUA: "Varias fichas: escoge cuál",
  INVALIDA: "Línea incompleta",
}

/**
 * /admin/recopilacion — Cargar formas de un territorio tomadas de libros y
 * cartillas. Quedan con el sello «Fuente: Recopilado por PIIYAAK - YBC»
 * hasta que la comunidad las valide.
 */
export default function RecopilacionPage() {
  const [terrs, setTerrs] = useState<{ id: string; nombre: string }[]>([])
  const [fuentes, setFuentes] = useState<Fuente[]>([])
  const [territorioId, setTerritorioId] = useState("")
  const [fuenteId, setFuenteId] = useState("fuente-s02")
  const [texto, setTexto] = useState("")
  const [plan, setPlan] = useState<Linea[] | null>(null)
  const [asignaciones, setAsignaciones] = useState<Record<number, string>>({})
  const [aviso, setAviso] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    pedir<{ territorios: { id: string; nombre: string }[] }>("/api/territorios?todos=1")
      .then((r) => {
        setTerrs(r.territorios)
        setTerritorioId(r.territorios.find((t) => t.id !== "wila")?.id ?? "")
      })
      .catch((e: Error) => setError(e.message))
    pedir<{ fuentes: Fuente[] }>("/api/admin/fichas/fuentes").then((r) => setFuentes(r.fuentes)).catch(() => {})
  }, [])

  async function enviar(aplicar: boolean, asig = asignaciones) {
    setError("")
    setAviso("")
    try {
      const r = await pedir<{ plan: Linea[]; agregadas: number }>("/api/admin/fichas/recopilacion", {
        method: "POST",
        body: JSON.stringify({ territorioId, fuenteId, texto, aplicar, asignaciones: asig }),
      })
      setPlan(r.plan)
      if (aplicar) setAviso(`Listo: se agregaron ${r.agregadas} formas, pendientes de validación comunitaria.`)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const nuevas = plan?.filter((l) => l.estado === "NUEVA").length ?? 0
  return (
    <>
      <AdminPageHeader
        title="Recopilación por territorio"
        description="Formas tomadas de cartillas, libros y sitios web. Se muestran con su fuente hasta que la comunidad las valide; no cambian la escritura de otros territorios."
      />
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <select aria-label="Territorio" className="h-9 rounded-md border bg-background px-2 text-sm" value={territorioId}
            onChange={(e) => { setTerritorioId(e.target.value); setPlan(null) }}>
            {terrs.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
          <select aria-label="Fuente" className="h-9 rounded-md border bg-background px-2 text-sm" value={fuenteId}
            onChange={(e) => setFuenteId(e.target.value)}>
            {fuentes.map((f) => <option key={f.id} value={f.id}>{f.codigo} · {f.tipo === "obra" ? (f.anio ? `${f.nombre} (${f.anio})` : f.nombre) : f.corto}</option>)}
          </select>
        </div>
        <Textarea
          rows={10}
          className="font-mono text-sm"
          placeholder={"Una palabra por línea:  español ; forma ; de dónde se tomó (cartilla, libro con página, o enlace del sitio web)\nperro ; Alku ; Cartilla Nasa Yuwe 1, pág. 12\ngato ; Mishi ; https://ejemplo.org/diccionario"}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setPlan(null); setAsignaciones({}) }}
        />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => enviar(false)} disabled={!texto.trim() || !territorioId}>Revisar</Button>
          <Button onClick={() => enviar(true)} disabled={!plan || nuevas === 0}>Agregar {nuevas} formas</Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {aviso && <p className="text-sm text-emerald-700">{aviso}</p>}
        {plan && (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted-foreground"><th>Línea</th><th>Español</th><th>Forma</th><th>Referencia</th><th>Resultado</th></tr></thead>
            <tbody>
              {plan.map((l) => (
                <tr key={l.linea} className={l.estado === "NUEVA" ? "" : "text-muted-foreground"}>
                  <td>{l.linea}</td><td>{l.spanish}</td><td lang="pbb">{l.forma}</td><td>{l.referencia}</td>
                  <td>
                    {l.candidatas.length > 0 && l.estado !== "INVALIDA" ? (
                      <select
                        aria-label={`Ficha para la línea ${l.linea}`}
                        className="h-8 max-w-[18rem] rounded-md border bg-background px-1 text-sm"
                        value={asignaciones[l.linea] ?? l.fichaId ?? ""}
                        onChange={(e) => {
                          const asig = { ...asignaciones, [l.linea]: e.target.value }
                          if (!e.target.value) delete asig[l.linea]
                          setAsignaciones(asig)
                          void enviar(false, asig)
                        }}
                      >
                        <option value="">— Escoge la ficha —</option>
                        {l.candidatas.map((c) => (
                          <option key={c.fichaId} value={c.fichaId}>
                            {c.nasaYuwe} · {c.spanish} ({c.motivo})
                          </option>
                        ))}
                      </select>
                    ) : null}{" "}
                    <span className={l.estado === "NUEVA" ? "text-emerald-700" : ""}>{ESTADO[l.estado] ?? l.estado}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
