"use client"

import { useCallback } from "react"
import { shuffle } from "@/lib/game-utils"
import type { GrupoHomofono } from "@/lib/homofonos"
import { EligeAudioGame, type RondaAudio } from "./elige-audio-game"

const RONDAS = 8

/** «Homófonos»: suena una de las palabras parecidas y se elige cuál fue. */
export function HomofonosGame({ grupos }: { grupos: GrupoHomofono[] }) {
  const armar = useCallback((): RondaAudio[] => {
    // Solo grupos que se escriben distinto: si se escriben igual, no se distinguen al oído.
    const usables = grupos.filter((g) => !g.igual && g.palabras.some((p) => p.audioUrl))
    if (usables.length < 2) return []
    const rondas: RondaAudio[] = []
    for (let n = 0; n < RONDAS; n++) {
      const g = usables[n % usables.length]
      const conAudio = g.palabras.filter((p) => p.audioUrl)
      const w = shuffle(conAudio)[0]
      rondas.push({
        audio: w.audioUrl as string,
        correcta: w.id,
        revelar: `Sonó «${w.nasaYuwe}»: ${w.spanish}.`,
        opciones: shuffle([w, ...shuffle(g.palabras.filter((p) => p.id !== w.id)).slice(0, 3)]).map((p) => ({ id: p.id, texto: p.nasaYuwe, detalle: p.spanish })),
      })
    }
    return shuffle(rondas)
  }, [grupos])
  return <EligeAudioGame gameId="homofonos" armarRondas={armar} vacio="Aún no hay suficientes palabras parecidas con audio." />
}
