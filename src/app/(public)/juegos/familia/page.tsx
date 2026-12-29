"use client"

import Link from "next/link"
import { useState } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ArmaElArbol } from "@/components/juegos/familia/arma-el-arbol"
import { ComoLoLlamo } from "@/components/juegos/familia/como-lo-llamo"
import { ParejasMiSu } from "@/components/juegos/familia/parejas-mi-su"

const JUEGOS = [
  { id: "llamo", nombre: "¿Cómo lo llamo?" },
  { id: "arbol", nombre: "Arma el árbol" },
  { id: "parejas", nombre: "Parejas: mi y su" },
] as const

/** /juegos/familia — tres juegos para aprender el parentesco (Kwẽe Zi'j). */
export default function JuegosFamiliaPage() {
  const [juego, setJuego] = useState<(typeof JUEGOS)[number]["id"]>("llamo")
  return (
    <main id="contenido" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <div className="print:hidden">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Juegos", href: "/juegos" }, { label: "La familia" }]} />
        <h1 className="font-serif text-4xl font-bold text-primary">Juegos de la familia</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          En Nasa Yuwe de Kwẽe Zi&apos;j la palabra de un pariente depende de quién habla, de la relación y de quién es.{" "}
          <span className="rounded-full bg-amber-100 px-2 py-px text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Propuesta</span>{" "}
          Pendiente de revisión. <Link href="/parentesco" className="underline underline-offset-2">Ver todas las palabras</Link>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 border-b pb-3" role="tablist">
          {JUEGOS.map((j) => (
            <button
              key={j.id}
              type="button"
              role="tab"
              aria-selected={juego === j.id}
              onClick={() => setJuego(j.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${juego === j.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"}`}
            >
              {j.nombre}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5">
        {juego === "llamo" && <ComoLoLlamo />}
        {juego === "arbol" && <ArmaElArbol />}
        {juego === "parejas" && <ParejasMiSu />}
      </div>
    </main>
  )
}
