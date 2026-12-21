import Link from "next/link"
import { notFound } from "next/navigation"
import { ExternalLink } from "lucide-react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { EQUIPO, GRUPO_YBC_URL, integrante } from "@/lib/equipo"

export function generateStaticParams() {
  return EQUIPO.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = integrante((await params).slug)
  return p ? { title: `${p.nombre} — PIIYAAK`, description: `${p.nombre}, ${p.rol}. Equipo de PIIYAAK.` } : {}
}

export default async function IntegrantePage({ params }: { params: Promise<{ slug: string }> }) {
  const p = integrante((await params).slug)
  if (!p) notFound()
  return (
    <main id="contenido" className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Equipo", href: "/equipo" }, { label: p.nombre }]} />
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={p.foto}
          alt={p.nombre}
          className="h-48 w-48 shrink-0 rounded-2xl object-cover shadow-md"
          style={{ objectPosition: p.posicionFoto }}
        />
        <div>
          <h1 className="text-3xl font-serif font-bold text-primary">{p.nombre}</h1>
          <p className="text-sm text-muted-foreground">Pueblo {p.pueblo}</p>
          <p className="mt-3 font-medium">{p.rol}</p>
          {p.rolLargo && <p className="mt-2 leading-relaxed text-muted-foreground">{p.rolLargo}</p>}
          {p.redes.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.redes.map((r) => (
                <li key={r.url}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant px-3 py-1 text-sm hover:bg-surface-container-low"
                  >
                    {r.nombre}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="mt-10 text-sm text-muted-foreground">
        <Link href="/equipo" className="text-primary underline-offset-2 hover:underline">← Todo el equipo</Link>
        {" · "}
        <a href={GRUPO_YBC_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">
          Grupo YBC
        </a>
      </p>
    </main>
  )
}
