"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { BadgeCheck, BookMarked } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

type Fuente = {
  codigo: string
  nombre: string
  corto: string
  autor: string | null
  descripcion: string | null
  url: string | null
  escrituras: number
  obras?: {
    codigo: string | null
    obra: string
    autor: string | null
    url: string | null
    palabras: number
    enlace: boolean
    anio?: number | null
    clase?: string | null
    territorio?: string | null
    notas?: string | null
  }[]
}

/**
 * /fuentes — De dónde viene cada palabra mientras la comunidad la valida.
 * El sello «Fuente: …» de cada ficha enlaza aquí (/fuentes#S01).
 */
export default function FuentesPage() {
  const [d, setD] = useState<{ grupo: string; fuentes: Fuente[] } | null>(null)
  useEffect(() => {
    fetch("/api/fuentes")
      .then((r) => r.json())
      .then(setD)
      .catch(() => setD({ grupo: "", fuentes: [] }))
  }, [])

  // Al llegar desde un sello (#S01), llevar la vista a esa fuente.
  useEffect(() => {
    if (!d || typeof window === "undefined" || !window.location.hash) return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [d])

  return (
    <main className="container mx-auto max-w-3xl px-4 py-8 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Fuentes</h1>
        <p className="text-muted-foreground">
          Cada palabra del diccionario dice de dónde viene. Mientras la comunidad la revisa, lleva el sello
          <span className="mx-1 inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 text-xs text-amber-900">
            <BookMarked className="h-3 w-3" />Propuesta PIIYAAK (sin validar)
          </span>
          y, cuando los representantes del territorio la aprueban, el sello
          <span className="mx-1 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 text-xs text-emerald-800">
            <BadgeCheck className="h-3 w-3" />Validado por la comunidad
          </span>.
        </p>
      </header>

      {d?.grupo && (
        <section className="rounded-xl border p-4 space-y-1">
          <h2 className="font-semibold">{d.grupo}</h2>
          <p className="text-sm leading-relaxed">
            Grupo de trabajo e investigación de PIIYAAK. Aquí se hacen los procesos de validación de las fichas con los
            territorios y la escritura de las reglas gramaticales del Nasa Yuwe. Yovany Baicue construye la base de datos según su
            habla, sus recuerdos y lo que escucha y le sugieren los comuneros; para los demás territorios se recopilan libros y
            cartillas mientras se hace la validación. Puedes ver el avance de cada uno en{" "}
            <Link className="underline" href="/territorios">Territorios</Link>.
          </p>
        </section>
      )}

      {!d ? (
        <Skeleton className="h-48" />
      ) : (
        <ul className="space-y-3">
          {d.fuentes.map((f) => (
            <li key={f.codigo} id={f.codigo} className="scroll-mt-24 rounded-xl border p-4 space-y-1">
              <p className="text-xs text-muted-foreground">{f.codigo}</p>
              <h2 className="text-lg font-semibold">{f.corto}</h2>
              <p className="text-sm">{f.nombre}</p>
              {f.descripcion && <p className="text-sm text-muted-foreground leading-relaxed">{f.descripcion}</p>}
              {f.autor && <p className="text-xs text-muted-foreground">Responsable: {f.autor}</p>}
              <p className="text-xs text-muted-foreground">{f.escrituras} escrituras en el diccionario</p>
              {f.obras && f.obras.length > 0 && (
                <div className="pt-1">
                  <p className="text-sm font-medium">Cartillas, libros y sitios consultados</p>
                  <ul className="mt-1 space-y-2 text-sm">
                    {f.obras.map((o) => (
                      <li key={o.codigo ?? o.obra} id={o.codigo ?? undefined} className="scroll-mt-24 rounded-lg bg-muted/40 px-3 py-2 target:ring-2 target:ring-primary">
                        <p className="font-medium">
                          {o.url ? (
                            <a className="underline break-all" href={o.url} target="_blank" rel="noopener noreferrer">{o.obra}</a>
                          ) : (
                            o.obra
                          )}
                          {o.codigo && <span className="ml-1 text-xs font-normal text-muted-foreground">{o.codigo}</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {[o.clase ? o.clase[0]!.toUpperCase() + o.clase.slice(1) : null, o.autor, o.territorio, `${o.palabras} ${o.palabras === 1 ? "forma" : "formas"} en el diccionario`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {o.notas && <p className="mt-0.5 text-xs leading-relaxed">{o.notas}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {f.url && <a className="text-sm underline" href={f.url} target="_blank" rel="noopener noreferrer">Ver la fuente</a>}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
