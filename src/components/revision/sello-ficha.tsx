import { BadgeCheck, BookMarked } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Sello } from "@/lib/fichas/ficha-publica"

/**
 * Sello de la ficha: «Validado por la comunidad» (votado por los
 * representantes) o «Según la fuente» (tal como viene de la fuente
 * documental, pendiente de validación comunitaria).
 */
export function SelloFicha({ sello, pequeno = false }: { sello: Sello; pequeno?: boolean }) {
  const validado = sello.tipo === "VALIDADO"
  const Icono = validado ? BadgeCheck : BookMarked
  const clase = cn(
    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
    pequeno ? "text-[11px]" : "text-xs",
    validado ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"
  )
  // La fuente enlaza a /fuentes, donde se explica de dónde viene.
  if (!validado && sello.codigo) {
    return (
      <a
        href={`/fuentes#${sello.codigo}`}
        title={`${sello.detalle ? `${sello.detalle} ` : ""}Aún no lo ha validado la comunidad.`}
        className={cn(clase, "hover:underline")}
      >
        <Icono className="h-3 w-3" />
        {sello.texto}
      </a>
    )
  }
  return (
    <span
      title={
        validado
          ? "Revisado y aprobado por los representantes del territorio"
          : `${sello.detalle ? `${sello.detalle} ` : ""}Aún no lo ha validado la comunidad.`
      }
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5",
        pequeno ? "text-[11px]" : "text-xs",
        validado ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"
      )}
    >
      <Icono className="h-3 w-3" />
      {sello.texto}
    </span>
  )
}
