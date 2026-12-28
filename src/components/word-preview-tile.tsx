"use client"

import { useCallback, useState } from "react"
import { PreviewAudioButton } from "@/components/preview-audio-button"
import { cn } from "@/lib/utils"
import { getCategoryDisplay, parseCategories } from "@/components/word-detail"
import { AvisoOtroTerritorio } from "@/components/aviso-otro-territorio"
import { useVerForma } from "@/lib/preferencias-caja"

export interface WordPreview {
  id: string
  spanish: string
  nasaYuwe: string
  category?: string | null
  audioUrl?: string | null
  illustrationUrl?: string | null
  /** La forma que se ve es de otro territorio (no hay en el escogido). */
  territorioMostrado?: string
}

interface WordPreviewTileProps {
  word: WordPreview
  onOpen: (id: string) => void
  /**
   * "vertical": ilustración arriba (carrusel y Destacadas).
   * "horizontal": ilustración a la izquierda (Palabra del día).
   */
  layout?: "vertical" | "horizontal"
  /** Texto más grande (Palabra del día). */
  emphasis?: boolean
  className?: string
}

/** Patrón de rombos tenue para el cuadro sin ilustración. */
const ROMBOS = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'><path d='M14 3 25 14 14 25 3 14Z' fill='none' stroke='#173f35' stroke-opacity='0.12' stroke-width='1.5'/></svg>"
)}")`

/** Primera letra visible (respeta ẽ, ç, Ũ… como una sola letra). */
function inicial(texto: string): string {
  const t = texto.normalize("NFC").replace(/^[^\p{L}]+/u, "")
  const primera = Array.from(t)[0] ?? "?"
  const combinadas = t.slice(primera.length).match(/^\p{M}+/u)?.[0] ?? ""
  return (primera + combinadas).toLocaleUpperCase("es")
}

/**
 * Vista previa compacta de una palabra: Nasa Yuwe, español, categoría,
 * ilustración y audio. Toda la tarjeta abre la ficha; el botón de audio
 * solo reproduce (no propaga el clic). Sin ilustración, el cuadro
 * muestra la inicial de la palabra para que todas midan igual.
 */
export function WordPreviewTile({
  word,
  onOpen,
  layout = "vertical",
  emphasis = false,
  className,
}: WordPreviewTileProps) {
  const open = useCallback(() => onOpen(word.id), [onOpen, word.id])
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.target !== e.currentTarget) return
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        open()
      }
    },
    [open]
  )

  const [imagenRota, setImagenRota] = useState(false)
  const hasImage = Boolean(word.illustrationUrl) && !imagenRota
  const horizontal = layout === "horizontal"
  const verForma = useVerForma()
  const title = word.nasaYuwe ? verForma(word.nasaYuwe) : word.spanish
  const category = parseCategories(word.category ?? null)
    .map(getCategoryDisplay)
    .join(" · ")
  const subtitle = word.nasaYuwe ? word.spanish : null

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Ver ficha de ${title}${subtitle ? ` (${subtitle})` : ""}`}
      onClick={open}
      onKeyDown={onKeyDown}
      data-testid="word-preview-tile"
      className={cn(
        "group relative cursor-pointer rounded-xl border border-outline-variant/30 bg-surface-container-low transition-[box-shadow,border-color,transform] hover:border-secondary/40 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary",
        horizontal
          ? "flex items-center gap-3 p-2.5"
          : "flex flex-col p-2",
        className
      )}
    >
      {/* Cuadro de ilustración: siempre del mismo tamaño. Sin ilustración,
          la inicial de la palabra sobre el patrón de rombos. */}
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg",
          horizontal
            ? emphasis
              ? "h-28 w-28 sm:h-32 sm:w-32"
              : "h-20 w-20"
            : "aspect-square w-full"
        )}
      >
        {hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={word.illustrationUrl ?? undefined}
            alt={word.spanish}
            className="h-full w-full object-contain"
            loading="lazy"
            onError={() => setImagenRota(true)}
          />
        ) : (
          <span
            aria-hidden="true"
            data-testid="tile-sin-ilustracion"
            className="flex h-full w-full items-center justify-center bg-secondary-container/70"
            style={{ backgroundImage: ROMBOS, backgroundSize: "28px 28px" }}
          >
            <span lang={word.nasaYuwe ? "pbb" : undefined} className="font-sans font-extrabold leading-none text-montana/80" style={{ fontSize: horizontal ? "2.25rem" : "clamp(2.5rem, 9vw, 4rem)" }}>
              {inicial(title)}
            </span>
          </span>
        )}
        {category && (
          <span className="absolute left-0.5 top-0.5 inline-flex max-w-[85%] truncate rounded-full border border-secondary/30 bg-secondary-container/95 px-1.5 py-px text-2xs font-medium text-montana">
            {category}
          </span>
        )}
      </div>

      <div className={cn("flex min-w-0 items-end gap-1.5", horizontal ? "flex-1" : "px-1 pt-1.5 pb-0.5")}>
        <div className="min-w-0 flex-1">
          <h3
            lang={word.nasaYuwe ? "pbb" : undefined}
            className={cn(
              "min-w-0 truncate font-sans font-extrabold leading-tight tracking-tight text-primary",
              emphasis ? "text-3xl sm:text-4xl" : "text-lg"
            )}
          >
            {title}
          </h3>
          <AvisoOtroTerritorio territorio={word.territorioMostrado} className="mt-0.5" />
          {subtitle && (
            <p
              className={cn(
                "truncate text-muted-foreground",
                emphasis ? "text-lg" : "text-sm"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>
        <PreviewAudioButton src={word.audioUrl} label={title} size="sm" className="shrink-0" />
      </div>
    </article>
  )
}
