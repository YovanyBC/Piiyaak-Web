"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { Sparkles, WifiOff, ChevronRight, ChevronLeft } from "lucide-react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { useOnlineStatus } from "@/hooks/use-online-status"
import { useSuggestedWords } from "@/hooks/use-suggested-words"
import { WordPreviewTile } from "@/components/word-preview-tile"

// ─── Hydration-safe mount guard ─────────────────────────────────────────────

const emptySubscribe = () => () => {}
function useMounted(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface SuggestedWordsCarouselProps {
  /** Callback when the user clicks to see the full word detail */
  onWordSelect?: (wordId: string) => void
  /** Encima de la foto del hero: encabezado en crema y sin fondo. */
  sobreFoto?: boolean
}

// ─── Component ──────────────────────────────────────────────────────────────

export function SuggestedWordsCarousel({ onWordSelect, sobreFoto = false }: SuggestedWordsCarouselProps) {
  const mounted = useMounted()
  const isOnline = useOnlineStatus()
  const {
    words: wordsData,
    isLoading,
    isFromCache,
    neverConnected,
  } = useSuggestedWords()

  const trackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [activePage, setActivePage] = useState(0)
  const [visiblePerView, setVisiblePerView] = useState(1)
  const rafRef = useRef<number | null>(null)
  // Suprime handleScroll mientras el scroll es movido por nuestra animación
  // rAF: cada asignación a scrollLeft dispara un evento scroll que, de lo
  // contrario, sobrescribiría activePage con estados intermedios (flicker).
  const isAnimatingRef = useRef(false)

  // Easing de la casa: cubic-bezier(0.22, 1, 0.36, 1) (globals.css).
  const ease = useCallback((t: number) => {
    const x1 = 0.22, y1 = 1, x2 = 0.36, y2 = 1
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by
    const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u
    const sampleY = (u: number) => ((ay * u + by) * u + cy) * u
    const derivX = (u: number) => (3 * ax * u + 2 * bx) * u + cx
    let u = t
    for (let i = 0; i < 8; i++) {
      const x = sampleX(u) - t
      const d = derivX(u)
      if (Math.abs(x) < 1e-7) break
      if (Math.abs(d) < 1e-6) break
      u -= x / d
    }
    if (u < 0) u = 0
    if (u > 1) u = 1
    return sampleY(u)
  }, [])

  const animateScrollTo = useCallback((targetLeft: number, duration = 550) => {
    const track = trackRef.current
    if (!track) return
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    const startLeft = track.scrollLeft
    const delta = targetLeft - startLeft
    if (Math.abs(delta) < 1) {
      track.scrollLeft = targetLeft
      // Un animación previa pudo dejar el flag en true y su frame final
      // (que lo limpia) ya no correrá: lo limpiamos acá.
      isAnimatingRef.current = false
      return
    }
    isAnimatingRef.current = true
    // Con snap-mandatory, Chrome snapea cada asignación programática de
    // scrollLeft al punto de snap más cercano: la animación se corta a mitad
    // de camino con un salto seco. Desactivamos el snap SOLO mientras anima;
    // al restaurarlo, el re-snap del navegador cae sobre la posición ya
    // asentada (sin salto visible).
    track.style.scrollSnapType = "none"
    const startTime = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      track.scrollLeft = startLeft + delta * ease(t)
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = null
        // Liberamos la supresión DESPUÉS de la asignación final: el evento
        // scroll rezagado de esa asignación re-sincroniza activePage desde
        // la posición ya asentada.
        isAnimatingRef.current = false
        // "" restaura el snap de la clase Tailwind (snap-x snap-mandatory).
        track.style.scrollSnapType = ""
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }, [ease])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const words = wordsData ?? []

  const measureVisible = useCallback(() => {
    const track = trackRef.current
    const first = cardRefs.current[0]
    if (!track || !first || first.offsetWidth === 0) return
    // Cuento con el gap real: n cards caben si n*w + (n-1)*gap <= clientWidth,
    // i.e. n = floor((clientWidth + gap) / (w + gap)). Sin gap la fórmula
    // sobre-contaba en anchos intermedios y generaba pageCount incorrecto.
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const perView = Math.max(
      1,
      Math.floor((track.clientWidth + gap) / (first.offsetWidth + gap))
    )
    setVisiblePerView(perView)
  }, [])

  const pageCount = Math.max(1, Math.ceil(words.length / Math.max(1, visiblePerView)))

  useEffect(() => {
    measureVisible()
    const onResize = () => measureVisible()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [measureVisible, words.length])

  // Si un resize cambia pageCount, activePage puede quedar fuera de rango.
  useEffect(() => {
    setActivePage((prev) => Math.max(0, Math.min(prev, pageCount - 1)))
  }, [pageCount])

  // Índice de card con el que arranca cada página de scroll.
  const pageStartCardIndex = useCallback(
    (p: number) => Math.min(words.length - 1, p * Math.max(1, visiblePerView)),
    [words.length, visiblePerView]
  )

  const handleScroll = useCallback(() => {
    // Nuestra animación rAF mueve scrollLeft por frames: los eventos que
    // genera sobrescribirían activePage con posiciones intermedias.
    if (isAnimatingRef.current) return
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    if (maxScroll <= 0) {
      setActivePage(0)
      return
    }
    // La página activa es aquella cuyo *target de scroll clampeado* está más
    // cerca de la posición actual. El clampeo es clave: en la última página el
    // navegador limita scrollLeft a maxScroll, que NO coincide con el
    // offsetLeft de la card inicial de esa página (por eso la aritmética
    // anterior de round(scrollLeft/step) deducía una página equivocada y el
    // dot "volvía" a la primera).
    const scrollLeft = track.scrollLeft
    let best = 0
    let bestDist = Infinity
    for (let p = 0; p < pageCount; p++) {
      const el = cardRefs.current[pageStartCardIndex(p)]
      if (!el) continue
      const target = Math.min(el.offsetLeft, maxScroll)
      const dist = Math.abs(scrollLeft - target)
      if (dist < bestDist) {
        bestDist = dist
        best = p
      }
    }
    setActivePage(best)
  }, [pageCount, pageStartCardIndex])

  const scrollToPage = useCallback(
    (p: number) => {
      let page = p
      if (page < 0) page = pageCount - 1
      if (page >= pageCount) page = 0
      const el = cardRefs.current[pageStartCardIndex(page)]
      const track = trackRef.current
      if (el && track) {
        animateScrollTo(el.offsetLeft, 550)
      }
      setActivePage(page)
    },
    [pageCount, pageStartCardIndex, animateScrollTo]
  )

  const handleCardClick = useCallback(
    (wordId: string) => {
      onWordSelect?.(wordId)
    },
    [onWordSelect]
  )

  if (!mounted) return null

  // ─── Loading State ──────────────────────────────────────────────────────

  const header = (
    <div className="mb-2 flex items-center gap-2">
      <Sparkles className={`h-4 w-4 ${sobreFoto ? "text-amarillo-tierra" : "text-secondary"}`} aria-hidden="true" />
      <h2
        className={`text-sm font-semibold ${sobreFoto ? "text-crema" : "text-primary"}`}
        style={sobreFoto ? { textShadow: "0 1px 4px rgba(0,0,0,0.8)" } : undefined}
      >
        Palabras sugeridas
      </h2>
      <span className={`hidden text-xs sm:inline ${sobreFoto ? "text-crema/85" : "text-muted-foreground"}`}>
        · Las más buscadas por la comunidad
      </span>
      {isFromCache && (
        <span className="ml-auto inline-flex items-center gap-1 text-2xs text-tertiary">
          <WifiOff className="h-3 w-3" aria-hidden="true" />
          sin conexión
        </span>
      )}
    </div>
  )

  // Ancho de cada tarjeta: compacto (≈2,3 por fila en móvil, 6 en escritorio).
  const itemWidth = "w-[42%] sm:w-[28%] md:w-[19%] lg:w-[15.5%]"

  if (isLoading) {
    return (
      <section aria-busy="true">
        {header}
        <div data-slot="skeleton-word-detail" className="flex gap-3 overflow-hidden pb-1">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`shrink-0 ${itemWidth} rounded-xl border border-outline-variant/30 p-2`}>
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="mt-2 h-5 w-3/4" />
              <Skeleton className="mt-1 h-4 w-1/2" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (neverConnected || (!wordsData && !isOnline)) {
    return (
      <section>
        {header}
        <p className="text-sm text-muted-foreground">
          Conéctate para descubrir las palabras sugeridas
        </p>
      </section>
    )
  }

  if (words.length === 0) {
    return (
      <section>
        {header}
        <p className="text-sm text-muted-foreground">
          Hoy las palabras descansan —{" "}
          <Link href="/diccionario" className="font-medium text-primary underline-offset-4 hover:underline">
            Explorar el diccionario
          </Link>
        </p>
      </section>
    )
  }

  return (
    <section>
      {header}
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex items-start gap-3 overflow-x-auto snap-x snap-mandatory pb-1 scrollbar-hide"
          style={{ scrollbarWidth: "none" }}
        >
          {words.map((word, i) => (
            <div
              key={word.id}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              className={`shrink-0 ${itemWidth} ${
                i % Math.max(1, visiblePerView) === 0 ? "snap-start" : "snap-none"
              }`}
            >
              <WordPreviewTile word={word} onOpen={handleCardClick} />
            </div>
          ))}
        </div>

        {pageCount > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToPage(activePage - 1)}
              className="absolute -left-3 top-1/3 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-outline-variant/30 bg-background/95 shadow md:flex"
              aria-label="Anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToPage(activePage + 1)}
              className="absolute -right-3 top-1/3 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-outline-variant/30 bg-background/95 shadow md:flex"
              aria-label="Siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {pageCount > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {Array.from({ length: pageCount }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => scrollToPage(i)}
              className={`h-2 w-2 rounded-full transition-all ${
                i === activePage ? "bg-primary w-4" : "bg-outline-variant/60"
              }`}
              aria-label={`Ir a página ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
