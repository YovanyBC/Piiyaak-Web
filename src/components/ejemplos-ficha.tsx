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

type PiezaPub = EjemploPublico["piezas"][number]

/** «Yat (casa) + -a' (es / está)»: de qué está hecha una palabra. */
export function explicarPieza(p: PiezaPub): string | null {
  if (!p.segmentos?.length) return null
  return p.segmentos
    .map((s) => {
      if (s.tipo === "morfema") return `-${s.texto.replace(/^-/, "")}${s.significado ? ` (${s.significado})` : ""}`
      if (s.tipo === "raiz") return `${s.texto}${s.nombre ? ` (${s.nombre.toLocaleLowerCase("es")})` : ""}`
      if (s.tipo === "union") return `${s.texto} (vocal de unión)`
      return `${s.texto} (sin identificar)`
    })
    .join(" + ")
}

/** Frase con sus palabras enlazadas: tocar una palabra muestra sus piezas y abre su ficha. */
function Frase({ e, fichaId }: { e: EjemploPublico; fichaId: string }) {
  const [abierta, setAbierta] = useState<number | null>(null)
  const detalle = abierta !== null ? e.piezas[abierta] : null
  return (
    <div>
      <p lang="pbb" className="text-sm font-medium text-primary">
        {e.piezas.map((p, i) => {
          const sep = i > 0 ? " " : ""
          const propia = p.fichaId === fichaId
          const tienePiezas = !!p.segmentos?.length
          if (!p.fichaId && !tienePiezas) return <span key={i}>{sep}{p.texto}</span>
          return (
            <span key={i}>
              {sep}
              <button
                type="button"
                onClick={() => setAbierta(abierta === i ? null : i)}
                aria-expanded={abierta === i}
                title="Ver de qué está hecha esta palabra"
                className={
                  propia
                    ? "font-bold underline decoration-terracota decoration-2 underline-offset-4"
                    : "underline decoration-dotted underline-offset-4 hover:text-terracota"
                }
              >
                {p.texto}
              </button>
            </span>
          )
        })}
      </p>
      {detalle && (
        <p className="mt-1 rounded bg-surface-container px-2 py-1 text-xs text-foreground">
          <span lang="pbb">{explicarPieza(detalle) ?? detalle.texto}</span>
          {detalle.fichaId && detalle.fichaId !== fichaId && (
            <>
              {" · "}
              <Link href={`/palabra/${detalle.fichaId}`} className="text-primary underline underline-offset-2">
                Ver la ficha
              </Link>
            </>
          )}
        </p>
      )}
    </div>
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
  const [miTerritorio] = useMiTerritorio()
  const terr = miTerritorio ?? TERRITORIO_POR_DEFECTO

  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => fetch(`/api/ejemplos?ficha=${encodeURIComponent(fichaId)}&territorio=${encodeURIComponent(terr)}`))
      .then((r) => (r?.ok ? r.json() : { ejemplos: [] }))
      .then((d: { ejemplos?: EjemploPublico[] }) => vivo && setEjemplos(d.ejemplos ?? []))
      .catch(() => vivo && setEjemplos([]))
    return () => {
      vivo = false
    }
  }, [fichaId, terr])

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
            {x.e.adaptado && (
              <>
                <p lang="pbb" className="text-sm font-medium text-primary">
                  {x.e.adaptado.lenta}
                </p>
                <p className="text-2xs text-muted-foreground">
                  Adaptado automáticamente para {x.e.adaptado.territorio} desde {x.e.territorio ?? "Kwẽe Zi'j"}, por confirmar. Original:
                </p>
              </>
            )}
            <Frase e={x.e} fichaId={fichaId} />
            {x.e.rapida && x.e.rapida !== x.e.lenta && (
              <p lang="pbb" className="text-xs text-muted-foreground">
                Palabra por palabra: {x.e.lenta}
              </p>
            )}
            <p className="mt-0.5 text-sm text-foreground">{x.e.es}</p>
            <p className="mt-1 text-2xs text-muted-foreground">
              {x.e.etiqueta}
              {x.e.territorio ? ` · ${x.e.territorio}` : ""}
              {x.e.estado !== "VALIDADO" && (
                <>
                  {" · "}
                  <Link href={`/revision/ejemplos?id=${x.e.id}`} className="underline underline-offset-2">
                    Revisar
                  </Link>
                </>
              )}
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
  const [rapida, setRapida] = useState("")
  const [lenta, setLenta] = useState("")
  const [es, setEs] = useState("")
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("")

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault()
    if ((!lenta.trim() && !rapida.trim()) || !es.trim()) return
    setEstado("enviando")
    const r = await fetch("/api/ejemplos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Si solo escribe una versión, el sistema propone la otra.
      body: JSON.stringify({ lenta: lenta.trim() || rapida, rapida: lenta.trim() ? rapida : "", es, fichaId, territorioId: miTerritorio ?? TERRITORIO_POR_DEFECTO }),
    }).catch(() => null)
    if (r?.ok) {
      const d = (await r.json()) as { estado: string }
      setEstado(d.estado === "EN_REVISION" ? "ok-revision" : "ok")
      setLenta("")
      setRapida("")
      setEs("")
    } else {
      const d = (await r?.json().catch(() => null)) as { message?: string } | null
      setEstado(r?.status === 401 ? "Inicia sesión para proponer ejemplos." : (d?.message ?? "No se pudo enviar. Intenta de nuevo."))
    }
  }

  return (
    <form onSubmit={enviar} className="grid gap-2 rounded-lg border border-dashed p-3">
      <label className="text-xs">
        Como se dice (hablado)
        <Input className="mt-1" lang="pbb" placeholder="Yata' wula'" value={rapida} onChange={(e) => setRapida(e.target.value)} maxLength={400} />
      </label>
      <label className="text-xs">
        Palabra por palabra (separado) <span className="text-muted-foreground">— opcional</span>
        <Input className="mt-1" lang="pbb" placeholder="Yat a' wula a'" value={lenta} onChange={(e) => setLenta(e.target.value)} maxLength={400} />
      </label>
      <p className="text-2xs text-muted-foreground">Basta con una de las dos: el sistema propone la otra y alguien del equipo la revisa.</p>
      <label className="text-xs">
        Traducción al español
        <Input className="mt-1" value={es} onChange={(e) => setEs(e.target.value)} maxLength={400} />
      </label>
      {estado === "ok-revision" && <p className="text-xs text-secondary">¡Gracias! Tu ejemplo quedó para revisión.</p>}
      {estado === "ok" && <p className="text-xs text-secondary">Ejemplo publicado como Propuesta PIIYAAK (sin validar).</p>}
      {estado && !["enviando", "ok", "ok-revision"].includes(estado) && <p className="text-xs text-destructive">{estado}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={estado === "enviando" || (!lenta.trim() && !rapida.trim()) || !es.trim()}>
          Enviar
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCerrar}>
          Cerrar
        </Button>
      </div>
    </form>
  )
}
