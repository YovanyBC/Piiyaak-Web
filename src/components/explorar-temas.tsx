"use client"

import { useEffect, useState } from "react"
import { WordPreviewTile, type WordPreview } from "@/components/word-preview-tile"
import { conTerritorio, useMiTerritorio } from "@/lib/mi-territorio"
import { cn } from "@/lib/utils"

type Tema = { slug: string; nombre: string; palabras: number; subtemas: { slug: string; nombre: string; palabras: number }[] }

const chip = (activo: boolean) =>
  cn(
    "rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-secondary",
    activo ? "border-primary bg-primary text-primary-foreground" : "border-outline-variant bg-surface-container-low hover:border-secondary"
  )

/** Explorar el diccionario por temas (y subtemas). */
export function ExplorarTemas({ onWordSelect }: { onWordSelect: (id: string) => void }) {
  const [temas, setTemas] = useState<Tema[] | null>(null)
  const [tema, setTema] = useState<string | null>(null)
  const [sub, setSub] = useState<string | null>(null)
  const [palabras, setPalabras] = useState<WordPreview[] | null>(null)
  const [miTerritorio] = useMiTerritorio()

  useEffect(() => {
    fetch("/api/dictionary/temas")
      .then((r) => r.json())
      .then((d: { temas: Tema[] }) => {
        setTemas(d.temas)
        if (d.temas[0]) setTema(d.temas[0].slug)
      })
      .catch(() => setTemas([]))
  }, [])

  const elegido = sub ?? tema
  useEffect(() => {
    if (!elegido) return
    let vivo = true
    setPalabras(null)
    fetch(conTerritorio(`/api/dictionary/temas/${encodeURIComponent(elegido)}`, miTerritorio))
      .then((r) => r.json())
      .then((d: { palabras?: WordPreview[] }) => vivo && setPalabras(d.palabras ?? []))
      .catch(() => vivo && setPalabras([]))
    return () => {
      vivo = false
    }
  }, [elegido, miTerritorio])

  if (temas === null) return <p className="py-8 text-center text-sm text-muted-foreground">Cargando temas…</p>
  if (temas.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay temas.</p>
  const actual = temas.find((t) => t.slug === tema)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-center gap-2" role="tablist" aria-label="Temas">
        {temas.map((t) => (
          <button key={t.slug} type="button" role="tab" aria-selected={t.slug === tema} className={chip(t.slug === tema)}
            onClick={() => { setTema(t.slug); setSub(null) }}>
            {t.nombre} <span className="opacity-70">· {t.palabras}</span>
          </button>
        ))}
      </div>
      {actual && actual.subtemas.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2" aria-label={`Subtemas de ${actual.nombre}`}>
          <button type="button" className={chip(sub === null)} onClick={() => setSub(null)}>Todo</button>
          {actual.subtemas.map((s) => (
            <button key={s.slug} type="button" className={chip(sub === s.slug)} onClick={() => setSub(s.slug)}>
              {s.nombre} <span className="opacity-70">· {s.palabras}</span>
            </button>
          ))}
        </div>
      )}
      {palabras === null ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Cargando palabras…</p>
      ) : (
        <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {palabras.map((w) => (
            <WordPreviewTile key={w.id} word={w} onOpen={onWordSelect} />
          ))}
        </div>
      )}
    </div>
  )
}
