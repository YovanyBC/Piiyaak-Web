"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { MapPin } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

type Terr = {
  id: string
  nombre: string
  corto: string
  nombreNasa: string | null
  nombreOficial: string | null
  otrosNombres: string[]
  municipio: string | null
  departamento: string | null
  palabras: number
  validadas: number
  talleres: number
  representantes: number
}

/**
 * /territorios — Los territorios Nasa con sus nombres (en Nasa Yuwe, el
 * oficial y como los conoce la gente) y lo que se ha hecho en cada uno.
 */
export default function TerritoriosPage() {
  const [terrs, setTerrs] = useState<Terr[] | null>(null)
  useEffect(() => {
    fetch("/api/territorios")
      .then((r) => r.json())
      .then((d: { territorios: Terr[] }) => setTerrs(d.territorios))
      .catch(() => setTerrs([]))
  }, [])

  return (
    <main className="container mx-auto max-w-5xl px-4 py-8 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Territorios</h1>
        <p className="max-w-3xl text-muted-foreground">
          Cada territorio tiene su forma de hablar y de escribir el Nasa Yuwe. Aquí puedes reconocer cada uno por su nombre en
          Nasa Yuwe, su nombre oficial o como lo conoces, y ver qué palabras ya tienen su escritura y cuáles validó la comunidad.
        </p>
      </header>
      {!terrs ? (
        <div className="grid gap-3 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {terrs.map((t) => (
            <li key={t.id}>
              <Link href={`/territorios/${t.id}`} className="block h-full rounded-xl border p-4 hover:bg-muted/40 transition-colors">
                <p lang="pbb" className="text-xl font-semibold text-primary">{t.nombreNasa || t.corto}</p>
                {(t.nombreOficial || (!t.nombreNasa && t.departamento)) && (
                  <p className="text-sm">{t.nombreOficial || t.departamento}</p>
                )}
                {(t.municipio || t.departamento) && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {[t.municipio, t.departamento].filter(Boolean).join(", ")}
                  </p>
                )}
                {t.otrosNombres.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">También: {t.otrosNombres.join(" · ")}</p>
                )}
                <p className="mt-3 text-sm">
                  <strong>{t.palabras}</strong> palabras con su escritura · <strong>{t.validadas}</strong> validadas · {t.talleres}{" "}
                  {t.talleres === 1 ? "taller" : "talleres"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
