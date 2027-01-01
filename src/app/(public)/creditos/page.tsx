import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CORREO_CONTACTO, EQUIPO, GRUPO_YBC_URL } from "@/lib/equipo"

export const metadata = {
  title: "Créditos — PIIYAAK",
  description: "Quiénes hacen PIIYAAK y de dónde vienen sus palabras, voces, fotografías e ilustraciones.",
}

const enlace = "text-primary underline-offset-2 hover:underline"

export default function CreditosPage() {
  return (
    <main id="contenido" className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Créditos" }]} />
      <h1 className="text-3xl sm:text-4xl font-serif font-bold text-primary">Créditos</h1>

      <section className="mt-6">
        <h2 className="text-xl font-semibold">Un proyecto de Grupo YBC</h2>
        <p className="mt-2 text-muted-foreground">
          <span lang="pbb" className="font-medium text-foreground">PIIYAAK · Kwe'w yuwe piiynxi yat</span> — la casa para
          aprender nuestra lengua — es un proyecto de{" "}
          <a href={GRUPO_YBC_URL} target="_blank" rel="noopener noreferrer" className={enlace}>Grupo YBC</a> y Saberes YBC.
        </p>
        <div className="mt-4 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/equipo/grupo-ybc.webp" alt="Grupo YBC" className="h-14 w-auto rounded" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/equipo/saberes-ybc.webp" alt="Saberes YBC" className="h-14 w-auto rounded" />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Equipo</h2>
        <ul className="mt-2 space-y-1">
          {EQUIPO.map((p) => (
            <li key={p.slug}>
              <Link href={`/equipo/${p.slug}`} className={enlace}>{p.nombre}</Link>
              <span className="text-muted-foreground"> — {p.rol}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          Y la comunidad: hablantes y colaboradores que aportan y validan. Cada audio dice quién habla y de qué territorio.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Palabras y fuentes</h2>
        <p className="mt-2 text-muted-foreground">
          Cada forma escrita indica su territorio y su fuente: el conocimiento propio de hablantes del equipo o las
          cartillas, libros y sitios consultados. Las que aún no han revisado los hablantes llevan el ícono de recopilación.{" "}
          <Link href="/fuentes" className={enlace}>Ver las fuentes</Link>.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Fotografía e ilustración</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Fotografías propias de Grupo YBC y PIIYAAK (Fotokwe).</li>
          <li>Üus Peña: dibujos originales; coloreados y vectorizados por PIIYAAK.</li>
          <li>Sxita: personaje propuesto por Yovany Baicue; la versión actual se hizo con inteligencia artificial mientras avanza su ilustración.</li>
          <li>PIIYAAK: algunas ilustraciones generadas con inteligencia artificial para el proyecto.</li>
        </ul>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        Contacto: <a href={`mailto:${CORREO_CONTACTO}`} className={enlace}>{CORREO_CONTACTO}</a> ·{" "}
        <a href="https://wa.me/573107327591" target="_blank" rel="noopener noreferrer" className={enlace}>WhatsApp 310 732 7591</a>
      </p>
    </main>
  )
}
