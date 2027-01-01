"use client"

import { useState } from "react"
import { BadgeCheck, BookMarked } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import type { Sello } from "@/lib/fichas/ficha-publica"

/** Lo que dice el ícono: validado por su comunidad, o recopilado. */
export function textoSello(tipo: Sello["tipo"], territorio?: string | null, cosa: "Escritura" | "Ejemplo" = "Escritura"): string {
  if (tipo !== "VALIDADO") return "Recopilación PIIYAAK"
  const v = cosa === "Ejemplo" ? "Ejemplo validado" : "Escritura validada"
  return territorio ? `${v} por la comunidad de ${territorio}` : `${v} por la comunidad`
}

/**
 * Solo el ícono; el texto sale al pasar el cursor, al llegar con el teclado o
 * al tocarlo. Qué significa cada uno se explica en /fuentes.
 */
export function SelloFicha({
  sello,
  territorio,
  referencia,
  cosa,
  className,
}: {
  sello: Pick<Sello, "tipo">
  territorio?: string | null
  /** Libro o cartilla con su página, debajo del texto. */
  referencia?: string | null
  cosa?: "Escritura" | "Ejemplo"
  className?: string
}) {
  const [abierto, setAbierto] = useState(false)
  const validado = sello.tipo === "VALIDADO"
  const Icono = validado ? BadgeCheck : BookMarked
  const texto = textoSello(sello.tipo, territorio, cosa)
  return (
    <Tooltip open={abierto} onOpenChange={setAbierto}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={referencia ? `${texto}. ${referencia}` : texto}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setAbierto(true) // en el celular no hay cursor
          }}
          className={cn(
            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-secondary",
            validado ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300",
            className
          )}
        >
          <Icono className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        {texto}
        {referencia && <span className="block opacity-80">{referencia}</span>}
      </TooltipContent>
    </Tooltip>
  )
}
