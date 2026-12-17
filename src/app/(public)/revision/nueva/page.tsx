"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { pedir } from "@/components/revision/textos"

type Opciones = { territorios: { id: string; nombre: string; corto: string }[]; categorias: { id: string; nombre: string }[] }

/** /revision/nueva — Proponer una ficha nueva (queda en votación, no se publica sola). */
export default function NuevaFichaPage() {
  const { status } = useSession()
  const router = useRouter()
  const [op, setOp] = useState<Opciones | null>(null)
  const [f, setF] = useState({ nasaYuwe: "", spanish: "", territorioId: "wila", categoriaId: "", notaCultural: "", comentario: "" })
  const [error, setError] = useState("")
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (status === "authenticated") pedir<Opciones>("/api/revision/opciones").then(setOp).catch((e: Error) => setError(e.message))
  }, [status])

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setError("")
    try {
      const r = await pedir<{ id: string }>("/api/revision/sugerencias", { method: "POST", body: JSON.stringify({ tipo: "CREAR", ...f }) })
      router.push(`/revision/${r.id}`)
    } catch (err) {
      setError((err as Error).message)
      setEnviando(false)
    }
  }

  if (status === "unauthenticated")
    return <main className="container mx-auto px-4 py-12 text-center text-muted-foreground">Inicia sesión para proponer una ficha.</main>

  const campo = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }) })
  return (
    <main className="container mx-auto max-w-xl px-4 py-6 space-y-4">
      <Link href="/revision" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Volver a la bandeja
      </Link>
      <h1 className="text-2xl font-semibold">Proponer una ficha nueva</h1>
      <p className="text-sm text-muted-foreground">
        Tu propuesta no se publica de inmediato: los representantes del territorio la revisan y se publica cuando el 75 % vota a favor.
      </p>
      <form onSubmit={enviar} className="space-y-3">
        <div className="space-y-1"><Label htmlFor="ny">Palabra en Nasa Yuwe</Label><Input id="ny" required maxLength={200} {...campo("nasaYuwe")} /></div>
        <div className="space-y-1"><Label htmlFor="es">En español</Label><Input id="es" required maxLength={200} {...campo("spanish")} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="terr">Territorio (forma de escribir)</Label>
            <select id="terr" className="h-9 w-full rounded-md border bg-background px-2 text-sm" {...campo("territorioId")}>
              {op?.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="cat">Categoría</Label>
            <select id="cat" className="h-9 w-full rounded-md border bg-background px-2 text-sm" {...campo("categoriaId")}>
              <option value="">Sin definir</option>
              {op?.categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-1"><Label htmlFor="nota">Nota cultural (opcional)</Label><Textarea id="nota" rows={3} {...campo("notaCultural")} /></div>
        <div className="space-y-1"><Label htmlFor="com">¿De dónde viene? Fuente o comentario (opcional)</Label><Textarea id="com" rows={2} {...campo("comentario")} /></div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={enviando}>Enviar a revisión</Button>
      </form>
    </main>
  )
}
