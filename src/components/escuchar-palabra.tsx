"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Volume2 } from "lucide-react"

/** Botón grande «Escuchar» para llegar desde un QR y oír de una vez. */
export function EscucharPalabra({ src, palabra }: { src: string | null; palabra: string }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [sonando, setSonando] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => () => audio.current?.pause(), [])
  if (!src) return <p className="flex min-h-11 items-center text-sm text-muted-foreground">Aún sin audio</p>

  const alternar = async () => {
    setError(false)
    if (!audio.current) {
      audio.current = new Audio(src)
      audio.current.onended = () => setSonando(false)
      audio.current.onpause = () => setSonando(false)
    }
    if (sonando) return audio.current.pause()
    try {
      setSonando(true)
      await audio.current.play()
    } catch {
      setSonando(false)
      setError(true)
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={alternar}
        aria-label={sonando ? `Pausar ${palabra}` : `Escuchar ${palabra}`}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        {sonando ? <Pause className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
        {sonando ? "Pausar" : "Escuchar"}
      </button>
      {error && <p role="alert" className="mt-1 text-xs">No se pudo reproducir. Revisa la conexión.</p>}
    </>
  )
}
