"use client"

import { useCallback } from "react"
import { shuffle } from "@/lib/game-utils"
import { EligeAudioGame, type RondaAudio } from "./elige-audio-game"

export type PalabraImagen = { id: string; spanish: string; nasaYuwe: string; audioUrl: string; illustrationUrl: string }

const RONDAS = 8

/** «Imágenes y sonidos»: suena la palabra y se elige su dibujo, sin texto. */
export function ImagenesGame({ palabras }: { palabras: PalabraImagen[] }) {
  const armar = useCallback((): RondaAudio[] => {
    if (palabras.length < 4) return []
    return shuffle(palabras)
      .slice(0, RONDAS)
      .map((w) => {
        const otras = shuffle(palabras.filter((p) => p.id !== w.id && p.illustrationUrl !== w.illustrationUrl)).slice(0, 3)
        return {
          audio: w.audioUrl,
          correcta: w.id,
          revelar: `${w.nasaYuwe} · ${w.spanish}`,
          opciones: shuffle([w, ...otras]).map((p) => ({ id: p.id, imagen: p.illustrationUrl })),
        }
      })
  }, [palabras])
  return <EligeAudioGame gameId="imagenes" armarRondas={armar} vacio="Aún no hay suficientes palabras con dibujo y audio." />
}
