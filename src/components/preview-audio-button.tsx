"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"

interface PreviewAudioButtonProps {
  /** URL del audio de la palabra. Sin URL no se pinta nada. */
  src: string | null | undefined
  /** Palabra en Nasa Yuwe, para la etiqueta accesible. */
  label: string
  /** Tamaño del botón: "md" (44 px, táctil) o "sm" (36 px). */
  size?: "md" | "sm"
  className?: string
}

/**
 * Botón de escuchar para las vistas previas (Palabra del Día, carrusel,
 * Destacadas). Reproduce sin abrir la ficha: el clic no se propaga a la
 * tarjeta. Al empezar a sonar pausa cualquier otro audio de vista previa,
 * para que nunca suenen dos a la vez.
 */
export function PreviewAudioButton({
  src,
  label,
  size = "md",
  className = "",
}: PreviewAudioButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    return () => {
      audio?.pause()
    }
  }, [])

  const toggle = useCallback(
    (event: React.MouseEvent | React.KeyboardEvent) => {
      event.stopPropagation()
      event.preventDefault()
      const audio = audioRef.current
      if (!audio) return
      if (isPlaying) {
        audio.pause()
        return
      }
      document
        .querySelectorAll<HTMLAudioElement>("audio[data-preview-audio]")
        .forEach((el) => {
          if (el !== audio) el.pause()
        })
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false))
    },
    [isPlaying]
  )

  if (!src) return null

  const dims = size === "sm" ? "h-9 w-9" : "h-11 w-11"
  const icon = size === "sm" ? "h-4 w-4" : "h-5 w-5"

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        onKeyDown={(e) => {
          // Enter/Espacio en el botón no deben abrir la ficha (tarjeta padre).
          if (e.key === "Enter" || e.key === " ") toggle(e)
        }}
        aria-label={isPlaying ? "Pausar" : `Escuchar ${label}`}
        aria-pressed={isPlaying}
        className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-colors hover:bg-primary/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${isPlaying ? "anim-audio-pulse" : ""} ${className}`}
      >
        {isPlaying ? (
          <Pause className={icon} aria-hidden="true" />
        ) : (
          <Play className={`${icon} ml-0.5`} aria-hidden="true" />
        )}
      </button>
      <audio
        ref={audioRef}
        data-preview-audio
        src={src}
        preload="none"
        className="hidden"
        aria-hidden="true"
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />
    </>
  )
}
