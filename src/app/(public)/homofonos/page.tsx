import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BotonSonido } from "@/components/boton-sonido"
import { agruparHomofonos } from "@/lib/homofonos"
import { palabrasPublicadas } from "@/lib/buscar-palabra"

export const revalidate = 3600
export const metadata: Metadata = {
  title: "Homófonos y palabras parecidas en Nasa Yuwe | PIIYAAK",
  description: "Palabras del Nasa Yuwe que se escriben igual o parecido pero se pronuncian distinto: el apóstrofo, la nasal o una vocal larga cambian el significado.",
}

export default async function HomofonosPage() {
  const grupos = agruparHomofonos(await palabrasPublicadas().catch(() => []))
  const parecidos = grupos.filter((g) => !g.igual)
  const iguales = grupos.filter((g) => g.igual)
  const Grupo = ({ g }: { g: (typeof grupos)[number] }) => (
    <li className="rounded-xl border bg-card p-4">
      <ul className="space-y-2">
        {g.palabras.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link href={`/palabra/${p.id}`} className="font-serif text-xl font-bold hover:text-primary" lang="pbb">
              {p.nasaYuwe}
            </Link>
            <span className="text-muted-foreground">{p.spanish}</span>
            {p.audioUrl && <BotonSonido src={p.audioUrl} palabra="Escuchar" />}
          </li>
        ))}
      </ul>
    </li>
  )
  return (
    <main id="contenido" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Diccionario", href: "/diccionario" }, { label: "Homófonos" }]} />
      <h1 className="font-serif text-3xl font-bold text-primary sm:text-4xl">Homófonos y palabras parecidas</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        En Nasa Yuwe, un apóstrofo, una nasal o una vocal larga cambian la palabra: <b lang="pbb">A&apos;te</b> es luna y{" "}
        <b lang="pbb">Ate</b> es limpio. Escúchalas juntas para notar la diferencia.
      </p>
      <p className="mt-3">
        <Link href="/juegos/homofonos" className="text-primary underline">
          Practica con el juego de homófonos
        </Link>
      </p>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold">Se escriben parecido</h2>
        {parecidos.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">{parecidos.map((g) => <Grupo key={g.clave} g={g} />)}</ul>
        ) : (
          <p className="mt-2 text-muted-foreground">Aún no hay grupos.</p>
        )}
      </section>

      {iguales.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-bold">Se escriben igual</h2>
          <p className="text-sm text-muted-foreground">Misma escritura con más de un significado. Algunas suenan igual y otras no.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">{iguales.map((g) => <Grupo key={g.clave} g={g} />)}</ul>
        </section>
      )}
    </main>
  )
}
