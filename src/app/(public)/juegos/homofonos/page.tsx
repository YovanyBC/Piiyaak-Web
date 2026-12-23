import { Ear } from "lucide-react"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { SoundToggle } from "@/components/juegos/sound-toggle"
import { HomofonosGame } from "@/components/juegos/homofonos-game"
import { agruparHomofonos } from "@/lib/homofonos"
import { palabrasPublicadas } from "@/lib/buscar-palabra"

export const revalidate = 3600
export const metadata = { title: "Homófonos — Juegos | PIIYAAK" }

export default async function HomofonosJuegoPage() {
  const grupos = agruparHomofonos(await palabrasPublicadas().catch(() => []))
  return (
    <main id="contenido" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Juegos", href: "/juegos" }, { label: "Homófonos" }]} />
      <div className="mb-2 flex items-center gap-2">
        <Ear className="h-7 w-7 text-primary" aria-hidden />
        <h1 className="font-serif text-3xl font-bold text-primary">Homófonos</h1>
        <div className="ml-auto">
          <SoundToggle />
        </div>
      </div>
      <p className="mb-8 text-muted-foreground">
        Palabras que se escriben casi igual pero suenan distinto. Escucha y elige cuál fue.{" "}
        <Link href="/homofonos" className="text-primary underline">
          Ver la lista
        </Link>
        .
      </p>
      <HomofonosGame grupos={grupos} />
    </main>
  )
}
