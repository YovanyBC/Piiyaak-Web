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
 * Aquí se explica lo que dicen los íconos de las fichas.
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
        <p className="text-muted-foreground">Cada forma escrita lleva un ícono que dice de dónde viene. Pasa el cursor o tócalo para leerlo.</p>
        <dl className="grid gap-3 pt-2 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <dt className="flex items-center gap-2 font-semibold">
              <BadgeCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-300" aria-hidden /> Escritura validada
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">Los representantes del territorio la revisaron y la aprobaron con sus votos.</dd>
          </div>
          <div className="rounded-xl border p-4">
            <dt className="flex items-center gap-2 font-semibold">
              <BookMarked className="h-5 w-5 text-amber-700 dark:text-amber-300" aria-hidden /> Recopilación PIIYAAK
            </dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              La registró el equipo, de su propia habla o de cartillas y libros. Aún no la ha validado la comunidad. Las conjugaciones se arman con las
              reglas de Kwẽe Zi&apos;j: si un hablante lo dice distinto, vale lo que dice el hablante.
            </dd>
          </div>
        </dl>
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
