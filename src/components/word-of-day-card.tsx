"use client"

import { useSyncExternalStore } from "react"
import { Sparkles, WifiOff } from "lucide-react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { useOnlineStatus } from "@/hooks/use-online-status"
import { useWordOfDay } from "@/hooks/use-word-of-day"
import { WordPreviewTile } from "@/components/word-preview-tile"

// ─── Hydration-safe mount guard ─────────────────────────────────────────────

const emptySubscribe = () => () => {}
function useMounted(): boolean {
  return useSyncExternalStore(emptySubscribe, () => true, () => false)
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface WordOfDayCardProps {
  /** Callback when the user clicks to see the full word detail */
  onWordSelect?: (wordId: string) => void
}

function Header({ date, offline }: { date?: string | null; offline?: boolean }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <Sparkles className="h-4 w-4 text-secondary" aria-hidden="true" />
      <h2 className="text-sm font-semibold text-primary">Palabra del día</h2>
      {date && (
        <span className="text-xs text-muted-foreground">
          ·{" "}
          {new Date(date + "T00:00:00").toLocaleDateString("es-CO", {
            day: "numeric",
            month: "long",
          })}
        </span>
      )}
      {offline && (
        <span className="ml-auto inline-flex items-center gap-1 text-2xs text-tertiary">
          <WifiOff className="h-3 w-3" aria-hidden="true" />
          sin conexión
        </span>
      )}
    </div>
  )
}

// ─── Component ──────────────────────────────────────────────────────────────

/**
 * Palabra del día, sin caja extra: encabezado corto y una sola tarjeta
 * compacta (Nasa Yuwe, español, categoría, ilustración con el audio en la
 * esquina). Toda la tarjeta abre la ficha; el audio solo reproduce.
 */
export function WordOfDayCard({ onWordSelect }: WordOfDayCardProps) {
  const mounted = useMounted()
  const isOnline = useOnlineStatus()
  const {
    word: wordData,
    date: wordDate,
    isLoading,
    isFromCache,
    neverConnected,
  } = useWordOfDay()

  if (!mounted) return null

  if (isLoading) {
    return (
      <section aria-busy="true">
        <Header />
        <div
          data-slot="skeleton-word-detail"
          className="flex items-center gap-3 rounded-xl border border-outline-variant/30 p-2.5"
        >
          <Skeleton className="h-28 w-28 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/3" />
          </div>
        </div>
      </section>
    )
  }

  if (neverConnected || (!wordData && !isOnline)) {
    return (
      <section>
        <Header />
        <p className="text-sm text-muted-foreground">
          Conéctate para descubrir la palabra del día
        </p>
      </section>
    )
  }

  if (!wordData) {
    return (
      <section>
        <Header />
        <p className="text-sm text-muted-foreground">
          Hoy la palabra descansa —{" "}
          <Link href="/diccionario" className="font-medium text-primary underline-offset-4 hover:underline">
            Explorar el diccionario
          </Link>
        </p>
      </section>
    )
  }

  return (
    <section>
      <Header date={wordDate} offline={isFromCache} />
      <WordPreviewTile
        word={wordData}
        layout="horizontal"
        emphasis
        onOpen={(id) => onWordSelect?.(id)}
      />
    </section>
  )
}
