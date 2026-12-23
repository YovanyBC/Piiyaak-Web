"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CheckCircle2, RefreshCw, Volume2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { reportGameResult, type GameId } from "@/lib/game-words"
import { playCorrect, playWin, playWrong } from "@/lib/game-sound"

/** Una opción: texto, imagen o ambos. */
export type OpcionAudio = { id: string; texto?: string; detalle?: string; imagen?: string | null }
export type RondaAudio = { audio: string; opciones: OpcionAudio[]; correcta: string; revelar?: string }

/**
 * Juego de escuchar y elegir: suena un audio y se elige la opción que le
 * corresponde. Sirve para «Imágenes y sonidos» (opciones con dibujo, sin
 * texto) y para «Homófonos» (formas que se escriben parecido).
 */
export function EligeAudioGame({
  gameId,
  armarRondas,
  vacio,
}: {
  gameId: GameId
  armarRondas: () => RondaAudio[]
  vacio: string
}) {
  const [rondas, setRondas] = useState<RondaAudio[] | null>(null)
  const [i, setI] = useState(0)
  const [elegida, setElegida] = useState<string | null>(null)
  const [aciertos, setAciertos] = useState(0)
  const [racha, setRacha] = useState(0)
  const [mejorRacha, setMejorRacha] = useState(0)
  const audio = useRef<HTMLAudioElement | null>(null)

  const nuevaPartida = useCallback(() => {
    setRondas(armarRondas())
    setI(0)
    setElegida(null)
    setAciertos(0)
    setRacha(0)
    setMejorRacha(0)
  }, [armarRondas])

  useEffect(() => {
    nuevaPartida()
  }, [nuevaPartida])

  const ronda = rondas?.[i]
  const sonar = useCallback(() => {
    if (!ronda) return
    audio.current?.pause()
    audio.current = new Audio(ronda.audio)
    void audio.current.play().catch(() => {})
  }, [ronda])

  // Suena solo al empezar cada ronda.
  useEffect(() => {
    if (ronda && elegida === null) sonar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, rondas])

  const terminado = rondas !== null && i >= rondas.length
  useEffect(() => {
    if (!terminado || !rondas) return
    playWin()
    void reportGameResult({ game: gameId, won: aciertos >= Math.ceil(rondas.length / 2), score: aciertos, streak: mejorRacha })
  }, [terminado, rondas, aciertos, mejorRacha, gameId])

  const elegir = (id: string) => {
    if (!ronda || elegida) return
    setElegida(id)
    if (id === ronda.correcta) {
      playCorrect()
      setAciertos((a) => a + 1)
      setRacha((r) => {
        setMejorRacha((m) => Math.max(m, r + 1))
        return r + 1
      })
    } else {
      playWrong()
      setRacha(0)
    }
  }

  const progreso = useMemo(() => (rondas ? Math.round((Math.min(i, rondas.length) / rondas.length) * 100) : 0), [i, rondas])

  if (rondas === null) return null
  if (rondas.length === 0) return <p className="rounded-xl border p-6 text-center text-muted-foreground">{vacio}</p>

  if (terminado)
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-2xl border bg-card p-8 text-center">
        <p className="font-serif text-4xl font-bold text-primary">
          {aciertos} / {rondas.length}
        </p>
        <p className="text-muted-foreground">Mejor racha: {mejorRacha}</p>
        <Button onClick={nuevaPartida}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden /> Jugar otra vez
        </Button>
      </div>
    )

  const conImagen = ronda!.opciones.some((o) => o.imagen)
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span>
          Ronda {i + 1} de {rondas.length}
        </span>
        <Progress value={progreso} className="h-2 flex-1" />
        <span>Racha {racha}</span>
      </div>
      <div className="flex justify-center">
        <Button size="lg" variant="secondary" onClick={sonar} className="h-20 w-20 rounded-full" aria-label="Escuchar otra vez">
          <Volume2 className="h-9 w-9" aria-hidden />
        </Button>
      </div>
      <ul className={conImagen ? "grid grid-cols-2 gap-3" : "grid gap-3 sm:grid-cols-2"}>
        {ronda!.opciones.map((o) => {
          const esCorrecta = o.id === ronda!.correcta
          const marcada = elegida !== null && (esCorrecta || o.id === elegida)
          return (
            <li key={o.id}>
              <button
                type="button"
                onClick={() => elegir(o.id)}
                disabled={elegida !== null}
                aria-label={o.texto ?? "Opción con dibujo"}
                className={`relative flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 bg-card p-3 transition-colors ${
                  marcada ? (esCorrecta ? "border-green-600" : "border-red-600") : "hover:border-primary"
                }`}
              >
                {o.imagen && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.imagen} alt="" className="aspect-square w-full max-w-40 object-contain" />
                )}
                {o.texto && (
                  <span className="font-serif text-xl font-bold" lang="pbb">
                    {o.texto}
                  </span>
                )}
                {o.detalle && elegida !== null && <span className="text-sm text-muted-foreground">{o.detalle}</span>}
                {marcada &&
                  (esCorrecta ? (
                    <CheckCircle2 className="absolute right-2 top-2 h-5 w-5 text-green-600" aria-hidden />
                  ) : (
                    <XCircle className="absolute right-2 top-2 h-5 w-5 text-red-600" aria-hidden />
                  ))}
              </button>
            </li>
          )
        })}
      </ul>
      {elegida !== null && (
        <div className="space-y-3 text-center">
          {ronda!.revelar && <p className="text-muted-foreground">{ronda!.revelar}</p>}
          <Button onClick={() => { setElegida(null); setI((x) => x + 1) }}>Siguiente</Button>
        </div>
      )}
    </div>
  )
}
