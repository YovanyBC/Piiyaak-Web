"use client"

import { ChevronDown } from "lucide-react"
import { TERRITORIO_POR_DEFECTO, useMiTerritorio } from "@/lib/mi-territorio"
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
  // Sin elección se muestra Kwẽe Zi'j: es la escritura principal de las fichas.
  const actual = lista.find((t) => t.id === (terr ?? TERRITORIO_POR_DEFECTO)) ?? lista[0]
  return (
    <label className={`relative inline-flex cursor-pointer items-center gap-1 text-sm ${className}`}>
      <span className="opacity-80">Territorio:</span>
      <span lang="pbb" className="font-semibold">{actual?.corto}</span>
      <ChevronDown className="h-4 w-4" aria-hidden="true" />
      <select
        aria-label="Territorio"
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 "
        value={actual?.id ?? ""}
        onChange={(e) => setTerr(e.target.value === TERRITORIO_POR_DEFECTO ? null : e.target.value || null)}
      >
        {lista.map((t) => (
          <option key={t.id} value={t.id}>
            {t.corto}
          </option>
        ))}
      </select>
    </label>
  )
}
