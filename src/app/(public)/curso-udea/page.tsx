import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ConvocatoriaUdea } from "@/components/convocatoria-udea"

export const metadata: Metadata = {
  title: "Cursos de Nasa Yuwe en la UdeA",
  description: "Cursos presenciales de Nasa Yuwe 1 y 2 en el Programa Multilingua de la Universidad de Antioquia. Inscripción en la página de la UdeA.",
  alternates: { canonical: "/curso-udea" },
}

export default function CursoUdeaPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Cursos", href: "/cursos" }, { label: "UdeA" }]} />
      <ConvocatoriaUdea conEnlace={false} />
      <section className="mt-8 space-y-3 text-sm leading-relaxed text-muted-foreground">
        <h2 className="font-sans text-lg font-bold text-foreground">Cómo inscribirte</h2>
        <p>
          La inscripción, los horarios y los requisitos los maneja la Universidad de Antioquia. Entra al curso que te interesa con los botones de
          arriba y sigue los pasos de la página de la UdeA.
        </p>
        <h2 className="pt-2 font-sans text-lg font-bold text-foreground">Mientras tanto, practica en PIIYAAK</h2>
        <p>
          Busca palabras en el <Link href="/diccionario" className="font-medium text-primary underline-offset-2 hover:underline">diccionario</Link>,
          escucha los <Link href="/sonidos" className="font-medium text-primary underline-offset-2 hover:underline">sonidos</Link> del alfabeto y
          repasa con los <Link href="/juegos" className="font-medium text-primary underline-offset-2 hover:underline">juegos</Link>.
        </p>
      </section>
    </main>
  )
}
