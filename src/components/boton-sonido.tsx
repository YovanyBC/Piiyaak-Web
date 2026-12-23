"use client"

import { useRef, useState } from "react"
import { Play, Pause } from "lucide-react"

/** Botón pequeño que reproduce una palabra de ejemplo del tablero de sonidos. */
export function BotonSonido({ src, palabra }: { src: string; palabra: string }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [sonando, setSonando] = useState(false)
  const alternar = () => {
    if (!audio.current) {
      audio.current = new Audio(src)
      audio.current.onended = () => setSonando(false)
    }
    if (sonando) {
      audio.current.pause()
      audio.current.currentTime = 0
      setSonando(false)
    } else {
      void audio.current.play().then(() => setSonando(true)).catch(() => setSonando(false))
    }
  }
  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={`${sonando ? "Detener" : "Escuchar"} ${palabra}`}
      className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs text-primary hover:bg-primary/10"
    >
      {sonando ? <Pause className="h-3 w-3" aria-hidden /> : <Play className="h-3 w-3" aria-hidden />}
      <span lang="pbb">{palabra}</span>
    </button>
  )
}
