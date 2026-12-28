import { MapPin } from "lucide-react"

/**
 * Marca pequeña junto a una forma que es de OTRO territorio (la palabra aún
 * no tiene forma en el territorio escogido), para no confundirla con la suya.
 */
export function AvisoOtroTerritorio({ territorio, className = "" }: { territorio?: string | null; className?: string }) {
  if (!territorio) return null
  const texto = `Forma de ${territorio}: aún no está en tu territorio`
  return (
    <span
      title={texto}
      aria-label={texto}
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-px text-2xs font-medium text-amber-800 dark:text-amber-300 ${className}`}
    >
      <MapPin className="h-3 w-3" aria-hidden />
      <span lang="pbb">{territorio}</span>
    </span>
  )
}
