"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { ArrowLeft, HandHeart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { pedir } from "@/components/revision/textos"

type Opciones = { territorios: { id: string; nombre: string }[]; colaboro: string[]; represento: string[] }

/**
 * /revision/colaborar — Ofrecerse como colaborador. Solo los colaboradores
 * ven «Sugerir un cambio» y pueden proponer fichas; nada se publica sin el
 * voto de los representantes del territorio.
 */
export default function ColaborarPage() {
  const { status } = useSession()
  const [op, setOp] = useState<Opciones | null>(null)
  const [territorioId, setTerritorioId] = useState("")
  const [acepto, setAcepto] = useState(false)
  const [listo, setListo] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status !== "authenticated") return
    pedir<Opciones>("/api/revision/opciones")
      .then((o) => {
        setOp(o)
        setTerritorioId(o.territorios[0]?.id ?? "")
      })
      .catch((e: Error) => setError(e.message))
  }, [status])

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    try {
      await pedir("/api/revision/colaborar", { method: "POST", body: JSON.stringify({ territorioId, acepto }) })
      setListo(true)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (status === "unauthenticated")
    return <main className="container mx-auto px-4 py-12 text-center text-muted-foreground">Inicia sesión para ofrecerte como colaborador.</main>

  const ya = (op?.colaboro.length ?? 0) > 0
  return (
    <main className="container mx-auto max-w-xl px-4 py-8 space-y-5">
      <Link href="/revision" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Revisión comunitaria
      </Link>
      <header className="space-y-2">
        <HandHeart className="h-9 w-9 text-primary" />
        <h1 className="text-2xl font-semibold">Colaborar con las fichas</h1>
        <p className="text-muted-foreground">
          Como colaborador puedes proponer correcciones, agregar cómo se escribe una palabra en tu territorio y proponer fichas
          nuevas. Tus propuestas no se publican solas: las revisan y votan los representantes elegidos por cada territorio.
        </p>
      </header>

      {listo || ya ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-2">
          <p className="font-medium">Ya eres colaborador. ¡Gracias!</p>
          <p className="text-sm">En cada palabra del diccionario verás el botón «Sugerir un cambio».</p>
          <Button asChild size="sm"><Link href="/diccionario">Ir al diccionario</Link></Button>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4 rounded-xl border p-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">¿De qué territorio es tu Nasa Yuwe?</span>
            <select className="h-9 w-full rounded-md border bg-background px-2" value={territorioId} onChange={(e) => setTerritorioId(e.target.value)}>
              {op?.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
            <span>
              Me comprometo a proponer con respeto y cuidado. Soy responsable de lo que envío y tengo derecho a compartirlo
              (si es de un libro o cartilla, digo cuál). Entiendo que la comunidad decide qué se publica.
            </span>
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={!acepto || !territorioId}>Ofrecerme como colaborador</Button>
        </form>
      )}
    </main>
  )
}
