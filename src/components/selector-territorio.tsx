"use client"

import { useEffect, useState } from "react"
import { MapPin } from "lucide-react"
import { useMiTerritorio } from "@/lib/mi-territorio"

type Terr = { id: string; corto: string; nombre: string; palabras: number }

/**
 * Selector «Mi territorio». Cambia la escritura que se ve en el diccionario
 * (si la palabra tiene forma de ese territorio). Se recuerda en el dispositivo.
 */
export function SelectorTerritorio({ className = "" }: { className?: string }) {
  const [terr, setTerr] = useMiTerritorio()
  const [lista, setLista] = useState<Terr[]>([])
  useEffect(() => {
    fetch("/api/territorios")
      .then((r) => (r.ok ? r.json() : { territorios: [] }))
      .then((d: { territorios: Terr[] }) => setLista(d.territorios ?? []))
      .catch(() => setLista([]))
  }, [])
  if (lista.length === 0) return null
  return (
    <label className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-xs text-white backdrop-blur ${className}`}>
      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="sr-only">Mi territorio</span>
      <select
        aria-label="Mi territorio"
        className="bg-transparent text-xs font-medium outline-none [&>option]:text-foreground"
        value={terr ?? ""}
        onChange={(e) => setTerr(e.target.value || null)}
      >
        <option value="">Escritura principal</option>
        {lista.map((t) => (
          <option key={t.id} value={t.id}>
            {t.corto} ({t.palabras})
          </option>
        ))}
      </select>
    </label>
  )
}
