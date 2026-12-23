import Link from "next/link"
import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { RELATOS } from "@/lib/relatos"

export const metadata: Metadata = {
  title: "Relatos en Nasa Yuwe | PIIYAAK",
  description: "Cuentos y relatos en Nasa Yuwe con su traducción al español, audio e ilustraciones.",
}

export default function RelatosPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Relatos" }]} />
      <h1 className="font-serif text-3xl font-bold text-primary sm:text-4xl">Relatos</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Lee y escucha historias en Nasa Yuwe, con su traducción y las palabras clave enlazadas al diccionario.
      </p>
      <ul className="mt-8 grid gap-6">
        {RELATOS.map((r) => (
          <li key={r.id}>
            <Link
              href={`/relatos/${r.id}`}
              className="group grid overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg sm:grid-cols-[240px_1fr]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.portada} alt="" className="h-48 w-full object-cover sm:h-full" loading="lazy" />
              <div className="space-y-2 p-5">
                <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Relato</span>
                <h2 className="font-serif text-2xl font-bold group-hover:text-primary" lang="pbb">
                  {r.titulo}
                </h2>
                <p className="text-muted-foreground">{r.tituloEs}</p>
                <p className="text-sm text-muted-foreground">De {r.autor}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
