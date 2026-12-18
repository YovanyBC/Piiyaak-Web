"use client"

import { useEffect, useState } from "react"

export type TerritorioPublico = {
  id: string
  nombre: string
  corto: string
  nombreNasa: string | null
  municipio: string | null
  departamento: string | null
  lugar: string | null
  lugarSub: string | null
  tituloDiccionario: string | null
  subtituloDiccionario: string | null
  descripcionDiccionario: string | null
  palabras: number
}

// Una sola consulta por visita, compartida por el selector y el encabezado.
let cache: Promise<TerritorioPublico[]> | null = null
function cargar(): Promise<TerritorioPublico[]> {
  cache ??= fetch("/api/territorios")
    .then((r) => (r.ok ? r.json() : { territorios: [] }))
    .then((d: { territorios?: TerritorioPublico[] }) => d.territorios ?? [])
    .catch(() => {
      cache = null
      return []
    })
  return cache
}

export function useTerritorios(): TerritorioPublico[] {
  const [lista, setLista] = useState<TerritorioPublico[]>([])
  useEffect(() => {
    let vivo = true
    void cargar().then((l) => vivo && setLista(l))
    return () => {
      vivo = false
    }
  }, [])
  return lista
}
