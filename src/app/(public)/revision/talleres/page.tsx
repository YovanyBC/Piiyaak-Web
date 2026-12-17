"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { ArrowLeft, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { fecha, pedir } from "@/components/revision/textos"

type Taller = {
  id: string
  territorio: string
  fecha: string
  lugar: string | null
  fichas: number
  consenso: number
  sinConsenso: number
  aplazadas: number
  asistentes: number
}
type Opciones = { territorios: { id: string; nombre: string; corto: string }[]; represento: string[] }

/** /revision/talleres — talleres comunitarios por territorio. */
export default function TalleresPage() {
  const { status, data: session } = useSession()
  const [talleres, setTalleres] = useState<Taller[] | null>(null)
  const [op, setOp] = useState<Opciones | null>(null)
  const [nuevo, setNuevo] = useState({ territorioId: "", fecha: new Date().toISOString().slice(0, 10), lugar: "" })
  const [error, setError] = useState("")

  useEffect(() => {
    if (status !== "authenticated") return
    pedir<{ talleres: Taller[] }>("/api/revision/talleres").then((r) => setTalleres(r.talleres)).catch((e: Error) => setError(e.message))
    pedir<Opciones>("/api/revision/opciones")
      .then((o) => {
        setOp(o)
        setNuevo((n) => ({ ...n, territorioId: o.represento[0] ?? o.territorios.find((t) => t.id === "wila")?.id ?? o.territorios[0]?.id ?? "" }))
      })
      .catch(() => {})
  }, [status])

  const rol = (session?.user as { role?: string } | undefined)?.role
  const puedeCrear = rol === "admin" || rol === "editor" || !!op?.represento.length

  async function crear(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    try {
      const r = await pedir<{ id: string }>("/api/revision/talleres", { method: "POST", body: JSON.stringify(nuevo) })
      window.location.assign(`/revision/talleres/${r.id}`)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (status === "unauthenticated")
    return <main className="container mx-auto px-4 py-12 text-center text-muted-foreground">Inicia sesión para ver los talleres.</main>

  return (
    <main className="container mx-auto max-w-4xl px-4 py-6 space-y-5">
      <Link href="/revision" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" />Revisión comunitaria
      </Link>
      <header>
        <h1 className="text-2xl font-semibold">Talleres</h1>
        <p className="text-sm text-muted-foreground">
          En cada taller se presenta una ficha, se habla de su historia y origen, luego de la pronunciación y al final de la escritura.
          Lo que se acuerda pasa a votación de los representantes.
        </p>
      </header>

      {puedeCrear && op && (
        <form onSubmit={crear} className="flex flex-wrap items-end gap-2 rounded-lg border p-3">
          <div className="space-y-1">
            <Label htmlFor="t-terr">Territorio</Label>
            <select id="t-terr" className="h-9 rounded-md border bg-background px-2 text-sm" value={nuevo.territorioId}
              onChange={(e) => setNuevo({ ...nuevo, territorioId: e.target.value })}>
              {op.territorios.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="t-fecha">Fecha</Label>
            <Input id="t-fecha" type="date" value={nuevo.fecha} onChange={(e) => setNuevo({ ...nuevo, fecha: e.target.value })} />
          </div>
          <div className="space-y-1 flex-1 min-w-40">
            <Label htmlFor="t-lugar">Lugar</Label>
            <Input id="t-lugar" placeholder="Casa del cabildo…" value={nuevo.lugar} onChange={(e) => setNuevo({ ...nuevo, lugar: e.target.value })} />
          </div>
          <Button type="submit">Crear taller</Button>
        </form>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {!talleres ? (
        <Skeleton className="h-32" />
      ) : talleres.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Todavía no hay talleres.</p>
      ) : (
        <ul className="space-y-2">
          {talleres.map((t) => (
            <li key={t.id}>
              <Link href={`/revision/talleres/${t.id}`} className="block rounded-lg border p-3 hover:bg-muted/50">
                <p className="font-semibold">{t.territorio} · {fecha(t.fecha)}{t.lugar ? ` · ${t.lugar}` : ""}</p>
                <p className="text-sm text-muted-foreground">
                  <Users className="mr-1 inline h-3.5 w-3.5" />{t.asistentes} asistentes · {t.fichas} fichas · {t.consenso} con consenso · {t.sinConsenso} sin consenso · {t.aplazadas} aplazadas
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
