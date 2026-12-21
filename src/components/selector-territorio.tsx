"use client"

import { ChevronDown } from "lucide-react"
import { useMiTerritorio } from "@/lib/mi-territorio"
import { useTerritorios } from "@/lib/territorios-cliente"

/**
 * Selector «Territorio» discreto (debajo del buscador del diccionario):
 * solo texto y una flecha, sin borde. El <select> nativo va encima,
 * transparente, así que conserva toda la función (teclado, lector de
 * pantalla y la lista nativa del celular). Se recuerda en el dispositivo.
 */
export function SelectorTerritorio({ className = "" }: { className?: string }) {
  const [terr, setTerr] = useMiTerritorio()
  const lista = useTerritorios()
  if (lista.length === 0) return null
  const actual = lista.find((t) => t.id === terr)
  return (
    <label className={`relative inline-flex cursor-pointer items-center gap-1 text-sm ${className}`}>
      <span className="opacity-80">Territorio:</span>
      <span lang="pbb" className="font-semibold">{actual?.corto ?? "Todos"}</span>
      <ChevronDown className="h-4 w-4" aria-hidden="true" />
      <select
        aria-label="Territorio"
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 [&>option]:text-black"
        value={terr ?? ""}
        onChange={(e) => setTerr(e.target.value || null)}
      >
        <option value="">Todos</option>
        {lista.map((t) => (
          <option key={t.id} value={t.id}>
            {t.corto}
          </option>
        ))}
      </select>
    </label>
  )
}
