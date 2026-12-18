"use client"

import { MapPin } from "lucide-react"
import { useMiTerritorio } from "@/lib/mi-territorio"
import { useTerritorios } from "@/lib/territorios-cliente"

/**
 * Selector «Mi territorio» (en la barra de navegación). Cambia la escritura
 * que se ve en el diccionario y su encabezado. Se recuerda en el dispositivo.
 */
export function SelectorTerritorio({ className = "", compacto = false }: { className?: string; compacto?: boolean }) {
  const [terr, setTerr] = useMiTerritorio()
  const lista = useTerritorios()
  if (lista.length === 0) return null
  return (
    <label className={`inline-flex items-center gap-2 text-sm ${className}`}>
      {compacto ? <MapPin className="h-4 w-4" aria-hidden="true" /> : <span className="whitespace-nowrap">Mi territorio</span>}
      <select
        aria-label="Mi territorio"
        className="h-8 max-w-[10rem] rounded-md border border-current/30 bg-transparent px-2 text-sm text-current outline-none [&>option]:text-black"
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
