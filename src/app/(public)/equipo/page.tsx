import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { EQUIPO, GRUPO_YBC_URL } from "@/lib/equipo"

export const metadata = {
  title: "Equipo — PIIYAAK",
  description: "Las personas que hacen PIIYAAK, un proyecto de Grupo YBC para preservar y fortalecer el Nasa Yuwe.",
}

export default function EquipoPage() {
  return (
    <main id="contenido" className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Equipo" }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary">Quiénes hacemos PIIYAAK</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Hablantes, ilustradores, dinamizadores y comunicadores. Y la comunidad: hablantes y colaboradores que aportan y
        validan cada palabra.
      </p>
      <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {EQUIPO.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/equipo/${p.slug}`}
              className="group block overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-low transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-secondary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.foto}
                alt={p.nombre}
                className="aspect-square w-full object-cover"
                style={{ objectPosition: p.posicionFoto }}
                loading="lazy"
              />
              <span className="block p-3">
                <span className="block font-semibold text-foreground group-hover:text-primary">{p.nombre}</span>
                <span className="block text-xs text-muted-foreground">Pueblo {p.pueblo}</span>
                <span className="mt-1 block text-xs">{p.rol}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-sm text-muted-foreground">
        PIIYAAK es un proyecto de{" "}
        <a href={GRUPO_YBC_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">
          Grupo YBC
        </a>
        . Mira también los <Link href="/creditos" className="text-primary underline-offset-2 hover:underline">créditos</Link>.
      </p>
    </main>
  )
}
