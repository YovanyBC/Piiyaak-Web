"use client"

/**
 * En la ficha: los representantes del territorio pueden votar que la forma
 * está correcta (sin esperar una propuesta). Se valida con 75 % a favor y al
 * menos 3 votos. Para los demás no se muestra nada.
 */
import { useEffect, useState } from "react"
import { BadgeCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { EstadoValidacion } from "@/lib/fichas/validacion"

export function ValidarForma({ escrituraId }: { escrituraId: string }) {
  const [e, setE] = useState<EstadoValidacion | null>(null)
  const [pidiendo, setPidiendo] = useState(false)
  const [comentario, setComentario] = useState("")
  const [msg, setMsg] = useState("")

  const cargar = () =>
    Promise.resolve()
      .then(() => fetch(`/api/validacion?escritura=${encodeURIComponent(escrituraId)}`))
      .then((r) => (r?.ok ? r.json() : null))
      .then((d: EstadoValidacion | null) => setE(d))
      .catch(() => setE(null))
  useEffect(() => {
    void cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escrituraId])

  if (!e || e.validada || !e.puedeVotar) return null

  const votar = async (decision: "APROBAR" | "PEDIR_CAMBIOS") => {
    setMsg("")
    const r = await fetch("/api/validacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ escrituraId, decision, comentario: decision === "PEDIR_CAMBIOS" ? comentario : undefined }),
    }).catch(() => null)
    const d = (await r?.json().catch(() => null)) as { message?: string; aplicada?: boolean } | null
    if (!r?.ok) return setMsg(d?.message ?? "No se pudo registrar el voto")
    setPidiendo(false)
    setMsg(d?.aplicada ? "¡Forma validada por la comunidad!" : "Voto registrado.")
    void cargar()
  }

  return (
    <div className="rounded-lg border border-dashed border-primary/40 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-medium">
        <BadgeCheck className="h-4 w-4 text-primary" aria-hidden /> Eres representante: ¿«<span lang="pbb">{e.forma}</span>» está bien escrita?
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {e.emitidos} {e.emitidos === 1 ? "voto" : "votos"} · {e.aFavor} a favor. Se valida con {e.porcentaje} % a favor y al menos {e.minimo} votos.
        {e.miVoto ? ` Tu voto: ${e.miVoto === "APROBAR" ? "está correcta" : "pediste cambios"} (puedes cambiarlo).` : ""}
      </p>
      {pidiendo ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <Input className="h-9 flex-1" value={comentario} onChange={(x) => setComentario(x.target.value)} placeholder="¿Qué habría que cambiar?" />
          <Button size="sm" variant="outline" disabled={!comentario.trim()} onClick={() => void votar("PEDIR_CAMBIOS")}>
            Enviar
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPidiendo(false)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void votar("APROBAR")} disabled={e.miVoto === "APROBAR"}>
            Está correcta
          </Button>
          <Button size="sm" variant="outline" onClick={() => setPidiendo(true)}>
            Pedir cambios
          </Button>
        </div>
      )}
      {msg && <p className="mt-1 text-xs text-secondary">{msg}</p>}
    </div>
  )
}
