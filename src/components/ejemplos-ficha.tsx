"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BookOpen, ChevronDown, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMiTerritorio, TERRITORIO_POR_DEFECTO } from "@/lib/mi-territorio"
import { useVerForma } from "@/lib/preferencias-caja"
import type { EjemploPublico } from "@/lib/ejemplos/ejemplos"

type Antiguo = { spanish: string; nasaYuwe: string }

/** Frase con sus palabras enlazadas: tocar una palabra abre su ficha. */
function Frase({ e, fichaId }: { e: EjemploPublico; fichaId: string }) {
  return (
    <p lang="pbb" className="text-sm font-medium text-primary">
      {e.piezas.map((p, i) => {
        const sep = i > 0 ? " " : ""
        if (p.fichaId === fichaId) return <span key={i}>{sep}<b className="underline decoration-terracota decoration-2 underline-offset-4">{p.texto}</b></span>
        if (p.fichaId)
          return (
            <span key={i}>
              {sep}
              <Link href={`/palabra/${p.fichaId}`} className="underline decoration-dotted underline-offset-4 hover:text-terracota" title="Ver la ficha de esta palabra">
                {p.texto}
              </Link>
            </span>
          )
        return <span key={i}>{sep}{p.texto}</span>
      })}
    </p>
  )
}

function Tarjeta({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border-l-2 border-terracota bg-surface-container-high px-3 py-2">{children}</div>
}

export function EjemplosFicha({ fichaId, antiguos }: { fichaId: string; antiguos?: Antiguo[] | null }) {
  const [ejemplos, setEjemplos] = useState<EjemploPublico[] | null>(null)
  const [todos, setTodos] = useState(false)
  const [proponer, setProponer] = useState(false)
  const verForma = useVerForma()

  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => fetch(`/api/ejemplos?ficha=${encodeURIComponent(fichaId)}`))
      .then((r) => (r?.ok ? r.json() : { ejemplos: [] }))
      .then((d: { ejemplos?: EjemploPublico[] }) => vivo && setEjemplos(d.ejemplos ?? []))
      .catch(() => vivo && setEjemplos([]))
    return () => {
      vivo = false
    }
  }, [fichaId])

  const viejos = (Array.isArray(antiguos) ? antiguos : []).filter((a) => a?.nasaYuwe?.trim())
  const lista = [
    ...(ejemplos ?? []).map((e) => ({ tipo: "nuevo" as const, e })),
    ...viejos.map((a) => ({ tipo: "antiguo" as const, a })),
  ]
  const visibles = todos ? lista : lista.slice(0, 1)

  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <BookOpen className="h-4 w-4 text-primary" aria-hidden />
        Ejemplos de uso
      </h3>
      {lista.length === 0 && ejemplos !== null && <p className="text-xs text-muted-foreground">Aún no hay ejemplos con esta palabra.</p>}
      {visibles.map((x, i) =>
        x.tipo === "nuevo" ? (
          <Tarjeta key={x.e.id}>
            <Frase e={x.e} fichaId={fichaId} />
            {x.e.rapida && (
              <p lang="pbb" className="text-xs text-muted-foreground">
                Hablado: {x.e.rapida}
              </p>
            )}
            <p className="mt-0.5 text-sm text-foreground">{x.e.es}</p>
            <p className="mt-1 text-2xs text-muted-foreground">
              {x.e.etiqueta}
              {x.e.territorio ? ` · ${x.e.territorio}` : ""}
            </p>
          </Tarjeta>
        ) : (
          <Tarjeta key={`a${i}`}>
            <p lang="pbb" className="text-sm font-medium text-primary">
              {verForma(x.a.nasaYuwe)}
            </p>
            <p className="mt-0.5 text-sm text-foreground">{x.a.spanish}</p>
          </Tarjeta>
        )
      )}
      <div className="flex flex-wrap gap-2">
        {lista.length > 1 && (
          <Button variant="ghost" size="sm" className="h-8 gap-1 px-2 text-xs" onClick={() => setTodos((t) => !t)} aria-expanded={todos}>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${todos ? "rotate-180" : ""}`} aria-hidden />
            {todos ? "Ver menos" : `Ver más ejemplos (${lista.length - 1})`}
          </Button>
        )}
        {!proponer && <BotonProponer onClick={() => setProponer(true)} />}
      </div>
      {proponer && <FormularioEjemplo fichaId={fichaId} onCerrar={() => setProponer(false)} />}
    </div>
  )
}

function BotonProponer({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" className="h-8 gap-1 px-2 text-xs" onClick={onClick}>
      <Plus className="h-3.5 w-3.5" aria-hidden /> Proponer un ejemplo
    </Button>
  )
}

function FormularioEjemplo({ fichaId, onCerrar }: { fichaId: string; onCerrar: () => void }) {
  const [miTerritorio] = useMiTerritorio()
  const [lenta, setLenta] = useState("")
  const [es, setEs] = useState("")
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("")

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if (!lenta.trim() || !es.trim()) return
    setEstado("enviando")
    const r = await fetch("/api/ejemplos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lenta, es, fichaId, territorioId: miTerritorio ?? TERRITORIO_POR_DEFECTO }),
    }).catch(() => null)
    if (r?.ok) {
      const d = (await r.json()) as { estado: string }
      setEstado(d.estado === "EN_REVISION" ? "ok-revision" : "ok")
      setLenta("")
      setEs("")
    } else {
      const d = (await r?.json().catch(() => null)) as { message?: string } | null
      setEstado(r?.status === 401 ? "Inicia sesión para proponer ejemplos." : (d?.message ?? "No se pudo enviar. Intenta de nuevo."))
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-2 rounded-lg border border-dashed p-3">
      <label className="text-xs">
        Frase en Nasa Yuwe
        <Input className="mt-1" lang="pbb" value={lenta} onChange={(e) => setLenta(e.target.value)} maxLength={400} />
      </label>
      <label className="text-xs">
        Traducción al español
        <Input className="mt-1" value={es} onChange={(e) => setEs(e.target.value)} maxLength={400} />
      </label>
      {estado === "ok-revision" && <p className="text-xs text-secondary">¡Gracias! Tu ejemplo quedó para revisión.</p>}
      {estado === "ok" && <p className="text-xs text-secondary">Ejemplo publicado como Propuesta PIIYAAK (sin validar).</p>}
      {estado && !["enviando", "ok", "ok-revision"].includes(estado) && <p className="text-xs text-destructive">{estado}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={estado === "enviando" || !lenta.trim() || !es.trim()}>
          Enviar
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCerrar}>
          Cerrar
        </Button>
      </div>
    </form>
  )
}
