"use client"

import { useEffect, useState } from "react"
import { PencilLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { pedir } from "./textos"

type FichaDetalle = {
  ficha: {
    id: string
    categoriaId: string | null
    notaCultural: string | null
    glosas: { id: string; texto: string; principal: boolean }[]
    escrituras: { id: string; forma: string; territorio: string | null; territorioId: string | null; principal: boolean }[]
  }
  categorias: { id: string; nombre: string }[]
  territorios: { id: string; nombre: string }[]
}

type Tipo = "forma" | "agregar" | "texto" | "categoriaId" | "notaCultural" | "retirar"

const OPCIONES: { id: Tipo; texto: string }[] = [
  { id: "forma", texto: "La escritura en Nasa Yuwe" },
  { id: "agregar", texto: "Agregar cómo se escribe en otro territorio" },
  { id: "texto", texto: "La traducción al español" },
  { id: "categoriaId", texto: "La categoría" },
  { id: "notaCultural", texto: "La nota cultural" },
  { id: "retirar", texto: "Retirar esta ficha" },
]

// Una sola consulta por visita: ¿esta persona puede proponer cambios?
let permisoCache: Promise<boolean> | null = null
function puedoSugerir(): Promise<boolean> {
  permisoCache ??= pedir<{ puedoSugerir?: boolean }>("/api/revision/opciones")
    .then((o) => !!o.puedoSugerir)
    .catch(() => {
      permisoCache = null
      return false
    })
  return permisoCache
}

/**
 * Botón «Sugerir un cambio» de la ficha pública. Abre un formulario corto;
 * la sugerencia va a la bandeja de revisión y solo se aplica con votos.
 * Solo se muestra a personas con sesión y en línea (lo decide quien lo usa)
 * que se ofrecieron como colaboradores; a las demás se les ofrece colaborar.
 */
export function SugerirCambio({ wordId }: { wordId: string }) {
  const [abierto, setAbierto] = useState(false)
  const [d, setD] = useState<FichaDetalle | null>(null)
  const [tipo, setTipo] = useState<Tipo>("forma")
  const [elementoId, setElementoId] = useState("")
  const [valor, setValor] = useState("")
  const [comentario, setComentario] = useState("")
  const [territorioId, setTerritorioId] = useState("")
  const [error, setError] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [permitido, setPermitido] = useState<boolean | null>(null)

  useEffect(() => {
    let vivo = true
    void puedoSugerir().then((v) => vivo && setPermitido(v))
    return () => {
      vivo = false
    }
  }, [])

  useEffect(() => {
    if (!abierto || d) return
    pedir<FichaDetalle>(`/api/revision/fichas/${wordId}`).then(setD).catch((e: Error) => setError(e.message))
  }, [abierto, d, wordId])

  useEffect(() => {
    if (!d) return
    if (tipo === "forma") {
      const e = d.ficha.escrituras.find((x) => x.principal) ?? d.ficha.escrituras[0]
      setElementoId(e?.id ?? "")
      setValor(e?.forma ?? "")
    } else if (tipo === "texto") {
      const g = d.ficha.glosas.find((x) => x.principal) ?? d.ficha.glosas[0]
      setElementoId(g?.id ?? "")
      setValor(g?.texto ?? "")
    } else if (tipo === "categoriaId") setValor(d.ficha.categoriaId ?? "")
    else if (tipo === "notaCultural") setValor(d.ficha.notaCultural ?? "")
    else if (tipo === "agregar") {
      const tiene = new Set(d.ficha.escrituras.map((e) => e.territorioId))
      setTerritorioId(d.territorios.find((t) => !tiene.has(t.id))?.id ?? "")
      setValor("")
    }
    else setValor("")
  }, [tipo, d])

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!d) return
    setEnviando(true)
    setError("")
    const body =
      tipo === "retirar"
        ? { tipo: "RETIRAR", fichaId: d.ficha.id, motivo: valor }
        : tipo === "agregar"
          ? { tipo: "AGREGAR_ESCRITURA", fichaId: d.ficha.id, territorioId, forma: valor, comentario }
          : {
            tipo: "CAMBIAR",
            elemento: tipo === "forma" ? "ESCRITURA" : tipo === "texto" ? "GLOSA" : "FICHA",
            elementoId: tipo === "forma" || tipo === "texto" ? elementoId : d.ficha.id,
            campo: tipo,
            valor: valor === "" && (tipo === "categoriaId" || tipo === "notaCultural") ? null : valor,
            comentario,
          }
    try {
      const r = await pedir<{ id: string }>("/api/revision/sugerencias", { method: "POST", body: JSON.stringify(body) })
      window.location.assign(`/revision/${r.id}`)
    } catch (err) {
      setError((err as Error).message)
      setEnviando(false)
    }
  }

  if (permitido === null) return null
  if (!permitido)
    return (
      <a href="/revision/colaborar" className="inline-flex items-center gap-1 px-2 text-xs text-muted-foreground hover:text-primary hover:underline">
        <PencilLine className="h-3.5 w-3.5" />¿Conoces esta palabra? Colabora
      </a>
    )

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAbierto(true)} className="text-muted-foreground">
        <PencilLine className="mr-1 h-4 w-4" />Sugerir un cambio
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sugerir un cambio</DialogTitle>
            <DialogDescription>Los representantes del territorio lo revisan. Se aplica cuando el 75 % vota a favor.</DialogDescription>
          </DialogHeader>
          {!d ? (
            <p className="text-sm text-muted-foreground">{error || "Cargando…"}</p>
          ) : (
            <form onSubmit={enviar} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="sc-tipo">¿Qué quieres cambiar?</Label>
                <select id="sc-tipo" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)}>
                  {OPCIONES.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}
                </select>
              </div>
              {tipo === "forma" && d.ficha.escrituras.length > 1 && (
                <select aria-label="Escritura" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={elementoId}
                  onChange={(e) => { setElementoId(e.target.value); setValor(d.ficha.escrituras.find((x) => x.id === e.target.value)?.forma ?? "") }}>
                  {d.ficha.escrituras.map((x) => <option key={x.id} value={x.id}>{x.forma}{x.territorio ? ` (${x.territorio})` : ""}</option>)}
                </select>
              )}
              {tipo === "agregar" && (
                <select aria-label="Territorio" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={territorioId}
                  onChange={(e) => setTerritorioId(e.target.value)}>
                  {d.territorios
                    .filter((t) => !d.ficha.escrituras.some((e) => e.territorioId === t.id))
                    .map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              )}
              {tipo === "categoriaId" ? (
                <select aria-label="Categoría" className="h-9 w-full rounded-md border bg-background px-2 text-sm" value={valor} onChange={(e) => setValor(e.target.value)}>
                  <option value="">Sin definir</option>
                  {d.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              ) : tipo === "notaCultural" || tipo === "retirar" ? (
                <Textarea
                  aria-label={tipo === "retirar" ? "Motivo" : "Nota cultural"}
                  placeholder={tipo === "retirar" ? "¿Por qué debería retirarse? (obligatorio, lo verá la comunidad)" : ""}
                  required={tipo === "retirar"}
                  rows={4}
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                />
              ) : (
                <Input
                  aria-label={tipo === "agregar" ? "Cómo se escribe en ese territorio" : "Nuevo valor"}
                  placeholder={tipo === "agregar" ? "Cómo se escribe en ese territorio" : ""}
                  lang={tipo === "forma" || tipo === "agregar" ? "pbb" : undefined}
                  required
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                />
              )}
              {tipo !== "retirar" && (
                <Textarea aria-label="Comentario" placeholder="¿Por qué? Fuente o explicación (opcional)" rows={2} value={comentario} onChange={(e) => setComentario(e.target.value)} />
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={enviando}>Enviar a revisión</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
