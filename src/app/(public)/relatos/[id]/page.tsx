import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { RELATOS, relatoPorId } from "@/lib/relatos"
import { claveForma, palabrasPublicadas } from "@/lib/buscar-palabra"

export const revalidate = 3600

export function generateStaticParams() {
  return RELATOS.map((r) => ({ id: r.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = relatoPorId((await params).id)
  if (!r) return {}
  return {
    title: `${r.titulo} (${r.tituloEs}) — Relato en Nasa Yuwe | PIIYAAK`,
    description: `Relato «${r.titulo}» de ${r.autor}, en Nasa Yuwe con traducción al español y audio.`,
    openGraph: { images: [r.portada] },
  }
}

export default async function RelatoPage({ params }: { params: Promise<{ id: string }> }) {
  const r = relatoPorId((await params).id)
  if (!r) notFound()
  // Palabras clave que ya tienen ficha en el diccionario.
  const palabras = await palabrasPublicadas().catch(() => [])
  const porForma = new Map<string, string>(palabras.map((w): [string, string] => [claveForma(w.nasaYuwe), w.id]))
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Relatos", href: "/relatos" }, { label: r.titulo }]} />
      <header className="grid gap-5 sm:grid-cols-[200px_1fr] sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={r.portada} alt={`Portada de ${r.titulo}`} className="w-full rounded-xl object-cover" />
        <div>
          <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Relato</span>
          <h1 className="mt-2 font-serif text-4xl font-bold text-primary" lang="pbb">
            {r.titulo}
          </h1>
          <p className="text-lg">{r.tituloEs}</p>
          <p className="text-sm text-muted-foreground">De {r.autor}</p>
        </div>
      </header>

      <section aria-label="Escuchar el relato" className="mt-6 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm font-medium">En Nasa Yuwe</p>
          <audio controls preload="none" src={r.audioNasa} className="w-full" />
        </div>
        {r.audioEs && (
          <div>
            <p className="mb-1 text-sm font-medium">En español</p>
            <audio controls preload="none" src={r.audioEs} className="w-full" />
          </div>
        )}
      </section>

      <article className="mt-8 space-y-8">
        {r.parrafos.map((p, i) => (
          <section key={i} className="space-y-3">
            {p.imagen && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.imagen} alt={`Ilustración del relato, parte ${i + 1}`} loading="lazy" className="w-full rounded-xl" />
            )}
            <p className="font-serif text-lg leading-relaxed" lang="pbb">
              {p.nasa}
            </p>
            <p className="leading-relaxed text-muted-foreground">{p.es}</p>
          </section>
        ))}
      </article>

      {r.vocabulario.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-bold">Palabras del relato</h2>
          <p className="text-sm text-muted-foreground">Las que ya tienen ficha llevan al diccionario.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {r.vocabulario.map((v) => {
              const id = porForma.get(claveForma(v.nasa))
              const contenido = (
                <>
                  <b lang="pbb">{v.nasa}</b> · {v.es}
                </>
              )
              return (
                <li key={v.nasa}>
                  {id ? (
                    <Link href={`/palabra/${id}`} className="inline-block rounded-full border px-3 py-1 text-sm hover:border-primary hover:text-primary">
                      {contenido}
                    </Link>
                  ) : (
                    <span className="inline-block rounded-full border border-dashed px-3 py-1 text-sm text-muted-foreground">{contenido}</span>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <details className="mt-10 rounded-xl border p-4">
        <summary className="cursor-pointer font-medium">Créditos</summary>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[200px_1fr]">
          {r.creditos.map((c) => (
            <div key={c.rol} className="contents">
              <dt className="text-muted-foreground">{c.rol}</dt>
              <dd>{c.nombre}</dd>
            </div>
          ))}
        </dl>
      </details>
    </main>
  )
}
