"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { estrellas, generarRonda, NIVELES, NUDOS, type Pregunta } from "@/lib/juegos-familia"
import { ArbolFamilia, LeyendaColores } from "./arbol"
import { sonar } from "./audio"

const CLAVE = "piiyaak-familia-nivel"
const leerNivel = () => {
  try {
    return Math.min(5, Math.max(1, Number(localStorage.getItem(CLAVE)) || 1))
  } catch {
    return 1
  }
}

/** Juego 1 · ¿Cómo lo llamo? — 10 preguntas por ronda, 5 niveles. */
export function ComoLoLlamo() {
  const [alcanzado, setAlcanzado] = useState(1)
  const [nivel, setNivel] = useState(1)
  const [ronda, setRonda] = useState<Pregunta[]>([])
  const [i, setI] = useState(0)
  const [elegida, setElegida] = useState<string | null>(null)
  const [aciertos, setAciertos] = useState(0)

  useEffect(() => {
    const n = leerNivel()
    setAlcanzado(n)
    setNivel(n)
  }, [])
  useEffect(() => {
    setRonda(generarRonda(nivel))
    setI(0)
    setElegida(null)
    setAciertos(0)
  }, [nivel])

  const q = ronda[i]
  const fin = ronda.length > 0 && i >= ronda.length
  const visibles = useMemo(() => NUDOS.filter((n) => n.id !== "yo").map((n) => n.id), [])

  const elegir = (o: string) => {
    if (!q || elegida) return
    setElegida(o)
    if (o === q.correcta) {
      setAciertos((a) => a + 1)
      sonar(q.correcta)
    }
  }
  const siguiente = () => {
    setElegida(null)
    setI((x) => x + 1)
  }

  useEffect(() => {
    if (!fin) return
    const e = estrellas(aciertos, ronda.length)
    if (e >= 2 && nivel === alcanzado && nivel < 5) {
      const n = nivel + 1
      setAlcanzado(n)
      try {
        localStorage.setItem(CLAVE, String(n))
      } catch {
        // sin almacenamiento
      }
    }
  }, [fin, aciertos, ronda.length, nivel, alcanzado])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Niveles">
        {NIVELES.map((n) => (
          <Button
            key={n.n}
            size="sm"
            variant={nivel === n.n ? "default" : "outline"}
            disabled={n.n > alcanzado}
            onClick={() => setNivel(n.n)}
            title={n.n > alcanzado ? "Gana 2 estrellas en el nivel anterior para abrirlo" : n.nombre}
          >
            {n.n}. {n.nombre}
          </Button>
        ))}
      </div>

      {fin ? (
        <div className="rounded-2xl border p-6 text-center">
          <div className="flex justify-center gap-1" aria-label={`${estrellas(aciertos, ronda.length)} estrellas`}>
            {[1, 2, 3].map((k) => (
              <Star key={k} className={`h-9 w-9 ${k <= estrellas(aciertos, ronda.length) ? "fill-amber-400 text-amber-500" : "text-muted-foreground"}`} />
            ))}
          </div>
          <p className="mt-2 text-lg font-semibold">
            {aciertos} de {ronda.length}
          </p>
          {alcanzado > nivel && <p className="text-sm text-secondary">¡Abriste el nivel {nivel + 1}!</p>}
          <div className="mt-3 flex justify-center gap-2">
            <Button
              onClick={() => {
                setRonda(generarRonda(nivel))
                setI(0)
                setAciertos(0)
              }}
            >
              Otra ronda
            </Button>
            {alcanzado > nivel && <Button variant="outline" onClick={() => setNivel(nivel + 1)}>Siguiente nivel</Button>}
          </div>
        </div>
      ) : q ? (
        <>
          <p className="text-sm text-muted-foreground">
            Pregunta {i + 1} de {ronda.length}
          </p>
          <p className="text-lg font-semibold">{q.texto}</p>
          {q.nudo && (
            <div className="mx-auto max-w-xl rounded-xl border bg-background p-2">
              <ArbolFamilia sexoYo={q.sexoYo} visibles={visibles} destacado={q.nudo} iluminar={!!elegida && elegida !== q.correcta} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {q.opciones.map((o) => {
              const bien = elegida && o === q.correcta
              const mal = elegida === o && o !== q.correcta
              return (
                <button
                  key={o}
                  type="button"
                  lang="pbb"
                  onClick={() => elegir(o)}
                  disabled={!!elegida}
                  className={`min-h-12 rounded-xl border-2 px-3 py-2 text-lg font-bold transition ${
                    bien ? "border-[#496B55] bg-[#D4E4D4]" : mal ? "border-[#B96F4A] bg-[#F3D9C8]" : "border-border bg-card hover:bg-muted"
                  }`}
                >
                  {o}
                </button>
              )
            })}
          </div>
          {elegida && (
            <div className={`flex items-center gap-3 rounded-xl p-3 ${elegida === q.correcta ? "bg-[#D4E4D4]" : "bg-[#F3D9C8]"}`} aria-live="polite">
              {elegida === q.correcta && <Image src="/media/sxita/sxita_medalla.webp" alt="Sxita celebra" width={56} height={56} />}
              <div className="flex-1 text-sm">
                <p className="font-semibold">{elegida === q.correcta ? "¡Muy bien!" : `Es ${q.correcta}.`}</p>
                <p>{q.explicacion}</p>
              </div>
              <Button onClick={siguiente} autoFocus>
                {i + 1 < ronda.length ? "Siguiente" : "Ver resultado"}
              </Button>
            </div>
          )}
          <LeyendaColores />
        </>
      ) : null}
    </div>
  )
}
