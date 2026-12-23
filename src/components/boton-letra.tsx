"use client"

import { useRef, useState } from "react"

/** Letra grande del tablero: al tocarla suena su grabación (si ya la hay). */
export function BotonLetra({ letra, audio }: { letra: string; audio: string | null }) {
  const ref = useRef<HTMLAudioElement | null>(null)
  const [sonando, setSonando] = useState(false)
  const tocar = () => {
    if (!audio) return
    ref.current?.pause()
    ref.current = new Audio(audio)
    ref.current.onended = () => setSonando(false)
    void ref.current.play().then(() => setSonando(true)).catch(() => setSonando(false))
  }
  return (
    <button
      type="button"
      onClick={tocar}
      disabled={!audio}
      aria-label={audio ? `Escuchar el sonido ${letra}` : `${letra}: grabación pendiente`}
      title={audio ? "Escuchar" : "Grabación pendiente"}
      className={`w-full rounded-md font-serif text-2xl font-bold transition-colors ${
        audio ? "text-primary hover:bg-primary/10" : "cursor-default text-foreground"
      } ${sonando ? "bg-primary/15" : ""}`}
      lang="pbb"
    >
      {letra}
    </button>
  )
}
