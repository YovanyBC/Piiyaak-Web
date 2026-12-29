"use client"

import { useEffect, useMemo, useState } from "react"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NUDOS, nudosDelNivel, palabraDeNudo, tarjetasImprimibles } from "@/lib/juegos-familia"
import type { Sexo } from "@/lib/parentesco"
import { ArbolFamilia, LeyendaColores } from "./arbol"
import { sonar } from "./audio"

const barajar = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

/** Juego 2 · Arma el árbol — toca una palabra y luego su recuadro. */
export function ArmaElArbol() {
  const [sexo, setSexo] = useState<Sexo>("hombre")
  const [nivel, setNivel] = useState<1 | 2 | 3>(1)
  const [puestas, setPuestas] = useState<Record<string, string>>({})
  const [elegida, setElegida] = useState<string | null>(null)
  const [estado, setEstado] = useState<Record<string, "bien" | "mal" | undefined>>({})
  const [banco, setBanco] = useState<string[]>([])

  const nudos = useMemo(() => nudosDelNivel(nivel, sexo), [nivel, sexo])
  useEffect(() => {
    setBanco(barajar(nudos.map((n) => palabraDeNudo(n.id, sexo)!)))
    setPuestas({})
    setEstado({})
    setElegida(null)
  }, [nudos, sexo])

  const libres = banco.filter((p) => !Object.values(puestas).includes(p))
  const tocarNudo = (id: string) => {
    if (id === "yo") return
    if (elegida) {
      setPuestas((x) => ({ ...Object.fromEntries(Object.entries(x).filter(([, v]) => v !== elegida)), [id]: elegida }))
      setEstado((e) => ({ ...e, [id]: undefined }))
      setElegida(null)
    } else if (puestas[id]) {
      // Tocar un recuadro lleno devuelve la palabra abajo.
      setPuestas((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== id)))
    }
  }
  const revisar = () => {
    const e: Record<string, "bien" | "mal"> = {}
    for (const [id, p] of Object.entries(puestas)) e[id] = palabraDeNudo(id, sexo) === p ? "bien" : "mal"
    setEstado(e)
    Object.entries(e).forEach(([id, v]) => v === "bien" && sonar(puestas[id]!))
    setTimeout(() => {
      setPuestas((x) => Object.fromEntries(Object.entries(x).filter(([id]) => e[id] !== "mal")))
      setEstado((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v === "bien")))
    }, 700)
  }
  const completo = nudos.length > 0 && nudos.every((n) => estado[n.id] === "bien")

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Button size="sm" variant={sexo === "hombre" ? "default" : "outline"} onClick={() => setSexo("hombre")}>
          Soy hombre
        </Button>
        <Button size="sm" variant={sexo === "mujer" ? "default" : "outline"} onClick={() => setSexo("mujer")}>
          Soy mujer
        </Button>
        <span className="mx-1 h-5 w-px bg-border" />
        {([1, 2, 3] as const).map((n) => (
          <Button key={n} size="sm" variant={nivel === n ? "default" : "outline"} onClick={() => setNivel(n)}>
            Nivel {n}
          </Button>
        ))}
        <Button size="sm" variant="ghost" className="ml-auto gap-1" onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden /> Imprimir tarjetas
        </Button>
      </div>
      <p className="text-sm text-muted-foreground print:hidden">Toca una palabra y luego su recuadro. Toca un recuadro lleno para devolver la palabra.</p>
      <div className="mx-auto max-w-2xl rounded-xl border bg-background p-2 print:hidden">
        <ArbolFamilia sexoYo={sexo} visibles={nudos.map((n) => n.id)} contenido={puestas} onTocar={tocarNudo} estado={estado} destacado={null} />
      </div>
      <div className="flex flex-wrap gap-2 print:hidden" aria-label="Palabras para ubicar">
        {libres.map((p) => (
          <button
            key={p}
            type="button"
            lang="pbb"
            onClick={() => setElegida(elegida === p ? null : p)}
            aria-pressed={elegida === p}
            className={`min-h-11 rounded-xl border-2 px-3 py-1.5 text-base font-bold ${elegida === p ? "border-[#d7ae55] bg-amber-50" : "border-border bg-card"}`}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 print:hidden">
        <Button onClick={revisar} disabled={Object.keys(puestas).length === 0}>
          Revisar
        </Button>
        {completo && <span className="font-semibold text-secondary">¡Árbol completo!</span>}
      </div>
      <div className="print:hidden">
        <LeyendaColores />
      </div>
      <Imprimible sexo={sexo} />
    </div>
  )
}

/** Lo que sale al imprimir: tarjetas (palabra grande, español pequeño) y el árbol vacío. */
function Imprimible({ sexo }: { sexo: Sexo }) {
  return (
    <div className="hidden print:block">
      <h2 className="mb-2 text-lg font-bold">La familia en Nasa Yuwe (Kwẽe Zi&apos;j) · Propuesta · PIIYAAK</h2>
      <div className="grid grid-cols-3 gap-2">
        {tarjetasImprimibles().map((t, i) => (
          <div key={i} className="break-inside-avoid rounded-lg border-2 border-dashed p-3 text-center">
            <p className="text-2xl font-extrabold" lang="pbb">
              {t.palabra}
            </p>
            <p className="text-xs">{t.es}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 break-before-page">
        <ArbolFamilia sexoYo={sexo} visibles={NUDOS.map((n) => n.id)} />
      </div>
      <p className="mt-2 text-xs">Fuente: Asened Chaca y Dolores Capaz. Pendiente de revisión con más mayores.</p>
    </div>
  )
}
