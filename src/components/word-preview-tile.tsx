"use client"

import { useCallback } from "react"
import { PreviewAudioButton } from "@/components/preview-audio-button"
import { cn } from "@/lib/utils"
import { getCategoryDisplay, parseCategories } from "@/components/word-detail"

export interface WordPreview {
  id: string
  spanish: string
  nasaYuwe: string
  category?: string | null
  audioUrl?: string | null
  illustrationUrl?: string | null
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

/**
 * Vista previa compacta de una palabra: Nasa Yuwe, español, categoría,
 * ilustración y audio. Toda la tarjeta abre la ficha; el botón de audio
 * solo reproduce (no propaga el clic). Con ilustración, el audio va en
 * la esquina de la imagen; sin ilustración, junto al nombre, para no dejar
 * huecos vacíos.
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

  const hasImage = Boolean(word.illustrationUrl)
  const horizontal = layout === "horizontal"
  const title = word.nasaYuwe || word.spanish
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
          ? cn("flex items-center gap-3 p-2.5", !hasImage && "w-fit min-w-56 max-w-full pr-5")
          : "flex flex-col p-2",
        className
      )}
    >
      {hasImage && (
        <div
          className={cn(
            "relative shrink-0",
            horizontal
              ? emphasis
                ? "h-28 w-28 sm:h-32 sm:w-32"
                : "h-20 w-20"
              : "aspect-square w-full"
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={word.illustrationUrl ?? undefined}
            alt={word.spanish}
            className="h-full w-full object-contain"
            loading="lazy"
          />
          {category && (
            <span className="absolute left-0.5 top-0.5 inline-flex max-w-[85%] truncate rounded-full border border-secondary/30 bg-secondary-container/95 px-1.5 py-px text-2xs font-medium text-montana">
              {category}
            </span>
          )}
        </div>
      )}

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
          {category && !hasImage && (
            <span className="mt-1 inline-flex max-w-full truncate rounded-full border border-secondary/30 bg-secondary-container px-1.5 py-px text-2xs font-medium text-montana">
              {category}
            </span>
          )}
        </div>
        <PreviewAudioButton src={word.audioUrl} label={title} size="sm" className="shrink-0" />
      </div>
    </article>
  )
}
