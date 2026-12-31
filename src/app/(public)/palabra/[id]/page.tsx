import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { db } from "@/lib/db"
import { fichaPublica } from "@/lib/fichas/ficha-publica"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CompartirPalabra } from "@/components/compartir-palabra"
import { EscucharPalabra } from "@/components/escuchar-palabra"

/**
 * /palabra/[id] — página propia de cada palabra (para buscadores y para
 * compartir): español, formas por territorio con su fuente y enlace a la
 * ficha completa del diccionario (con audio).
 */
export const revalidate = 3600

async function cargar(id: string) {
  const w = await db.dictionaryWord.findFirst({
    where: { id, status: "PUBLISHED" },
    select: { id: true, spanish: true, nasaYuwe: true, illustrationUrl: true, audioUrl: true },
  })
  if (!w) return null
  const ficha = await fichaPublica(db, id).catch(() => null)
  return { w, ficha }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await cargar((await params).id)
  if (!d) return {}
  const titulo = `${d.w.nasaYuwe} — ${d.w.spanish} en Nasa Yuwe`
  const territorios = [...new Set((d.ficha?.escrituras ?? []).map((e) => e.territorioCorto).filter(Boolean))]
  const descripcion = `${d.w.spanish} se dice «${d.w.nasaYuwe}» en Nasa Yuwe${
    territorios.length ? `. Formas por territorio: ${territorios.join(", ")}` : ""
  }. Escúchala y conoce su fuente en PIIYAAK.`
  return {
    title: `${titulo} | PIIYAAK`,
    description: descripcion,
    alternates: { canonical: `/palabra/${d.w.id}` },
    openGraph: { title: titulo, description: descripcion, images: d.w.illustrationUrl ? [d.w.illustrationUrl] : undefined },
  }
}

export default async function PalabraPage({ params }: { params: Promise<{ id: string }> }) {
  const d = await cargar((await params).id)
  if (!d) notFound()
  const { w, ficha } = d
  const escrituras = ficha?.escrituras ?? []
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: w.nasaYuwe,
    description: w.spanish,
    inLanguage: "pbb",
    inDefinedTermSet: { "@type": "DefinedTermSet", name: "Diccionario PIIYAAK de Nasa Yuwe", url: "https://piiyaak.com/diccionario" },
  }
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumbs items={[{ label: "Diccionario", href: "/diccionario" }, { label: w.spanish }]} />
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {w.illustrationUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={w.illustrationUrl} alt={w.spanish} className="h-48 w-48 shrink-0 rounded-2xl bg-surface-container-low object-contain" />
        )}
        <div className="min-w-0">
          <h1 lang="pbb" className="font-sans text-4xl font-extrabold tracking-tight text-primary">{w.nasaYuwe}</h1>
          <p className="mt-1 text-xl">{w.spanish}</p>
          {ficha?.categoria && <p className="mt-1 text-sm text-muted-foreground">{ficha.categoria}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <EscucharPalabra src={w.audioUrl} palabra={w.nasaYuwe} />
            <Link href={`/diccionario?palabra=${w.id}`} className="inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold">
              Ver la ficha completa
            </Link>
          </div>
        </div>
      </div>
      {escrituras.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Cómo se escribe en cada territorio</h2>
          <ul className="mt-3 divide-y rounded-xl border">
            {escrituras.map((e, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 p-3 text-sm">
                <span lang="pbb" className="text-base font-semibold text-primary">{e.forma}</span>
                <span>{e.territorioCorto ?? "Sin territorio"}</span>
                <span className="text-muted-foreground">· {e.sello.texto}</span>
                {e.referencia && <span className="text-muted-foreground">· {e.referencia}</span>}
                {!e.principal && e.audios[0] && <EscucharPalabra src={e.audios[0].url} palabra={e.forma} />}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Las formas marcadas «sin validar» aún no las han revisado los hablantes del territorio.{" "}
            <Link href="/fuentes" className="underline">Ver las fuentes</Link>.
          </p>
        </section>
      )}
      {ficha && <CompartirPalabra codigo={ficha.codigo} palabra={w.nasaYuwe} />}
    </main>
  )
}
