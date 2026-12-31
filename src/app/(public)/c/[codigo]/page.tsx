import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { db } from "@/lib/db"
import { buscarCartilla } from "@/lib/cartillas/buscar"
import { palabraDeCodigo } from "@/lib/fichas/enlace-codigo"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { EscucharPalabra } from "@/components/escuchar-palabra"

/** /c/C1-U01 y /c/C1-U01-P10 — lo que abre el QR de una página de las cartillas. */
export const dynamic = "force-dynamic"

type Props = { params: Promise<{ codigo: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = buscarCartilla((await params).codigo)
  if (!d) return {}
  const titulo = d.tipo === "unidad" ? `${d.unidad.titulo} · Cartilla ${d.cartilla.nombre}` : `Cartilla ${d.cartilla.nombre}`
  return { title: `${titulo} | PIIYAAK`, description: "Escucha en Nasa Yuwe las palabras de la cartilla." }
}

export default async function CartillaPage({ params }: Props) {
  const d = buscarCartilla((await params).codigo)
  if (!d) notFound()
  const { cartilla } = d

  if (d.tipo === "cartilla")
    return (
      <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="text-3xl font-extrabold text-primary">Cartilla <span lang="pbb">{cartilla.nombre}</span></h1>
        <ul className="mt-6 divide-y rounded-xl border">
          {cartilla.unidades.map((u) => (
            <li key={u.codigo}>
              <Link href={`/c/${u.codigo}`} className="flex min-h-12 items-center p-4 font-semibold hover:bg-surface-container-low">{u.titulo}</Link>
            </li>
          ))}
        </ul>
      </main>
    )

  // De a una, en el orden de la página; un código retirado no rompe la lista.
  const ids: string[] = []
  for (const c of d.codigos) {
    const id = await palabraDeCodigo(db, c)
    if (id && !ids.includes(id)) ids.push(id)
  }
  const filas = await db.dictionaryWord.findMany({
    where: { id: { in: ids }, status: "PUBLISHED" },
    select: { id: true, spanish: true, nasaYuwe: true, illustrationUrl: true, audioUrl: true },
  })
  const palabras = ids.flatMap((id) => filas.filter((f) => f.id === id))
  return (
    <main id="contenido" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: `Cartilla ${cartilla.nombre}`, href: `/c/${cartilla.codigo}` }, { label: d.unidad.titulo }]} />
      <h1 className="text-3xl font-extrabold text-primary">{d.unidad.titulo}</h1>
      {palabras.length > 0 ? (
        <>
          <p className="mt-1 text-muted-foreground">
            {d.pagina ? `Palabras de la página ${d.pagina}.` : "Palabras de esta unidad."} Toca el botón para escuchar.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {palabras.map((w) => (
              <li key={w.id} className="flex min-w-0 flex-col rounded-2xl border bg-card p-3">
                <Link href={`/palabra/${w.id}`} className="flex flex-1 flex-col">
                  {w.illustrationUrl && (
                    <img src={w.illustrationUrl} alt="" className="aspect-square w-full rounded-xl bg-surface-container-low object-contain" />
                  )}
                  <span lang="pbb" className="mt-2 break-words text-xl font-bold text-primary">{w.nasaYuwe}</span>
                  <span className="text-sm text-muted-foreground">{w.spanish}</span>
                </Link>
                <div className="mt-3">
                  <EscucharPalabra src={w.audioUrl} palabra={w.nasaYuwe} />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-4 rounded-xl border p-4">
          Esta unidad se trabaja leyendo, escribiendo y conversando. Si una palabra te hace falta, búscala en el{" "}
          <Link href="/diccionario" className="font-semibold underline">diccionario</Link> o escucha el relato{" "}
          <Link href="/relatos/tupa-mama" className="font-semibold underline">Tupa mama</Link>.
        </p>
      )}
      {d.pagina && (
        <Link href={`/c/${d.unidad.codigo}`} className="mt-6 inline-flex min-h-11 items-center rounded-full border px-5 font-semibold">
          Ver toda la unidad
        </Link>
      )}
    </main>
  )
}
