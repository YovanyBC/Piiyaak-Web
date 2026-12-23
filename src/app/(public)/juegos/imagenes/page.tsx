import { Images } from "lucide-react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { SoundToggle } from "@/components/juegos/sound-toggle"
import { ImagenesGame, type PalabraImagen } from "@/components/juegos/imagenes-game"
import { db } from "@/lib/db"

export const revalidate = 3600
export const metadata = { title: "Imágenes y sonidos — Juegos | PIIYAAK" }

export default async function ImagenesPage() {
  const palabras = (await db.dictionaryWord
    .findMany({
      where: { status: "PUBLISHED", audioUrl: { not: null }, illustrationUrl: { not: null } },
      select: { id: true, spanish: true, nasaYuwe: true, audioUrl: true, illustrationUrl: true },
    })
    .catch(() => [])) as PalabraImagen[]
  return (
    <main id="contenido" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Juegos", href: "/juegos" }, { label: "Imágenes y sonidos" }]} />
      <div className="mb-2 flex items-center gap-2">
        <Images className="h-7 w-7 text-primary" aria-hidden />
        <h1 className="font-serif text-3xl font-bold text-primary">Imágenes y sonidos</h1>
        <div className="ml-auto">
          <SoundToggle />
        </div>
      </div>
      <p className="mb-8 text-muted-foreground">Escucha la palabra en Nasa Yuwe y toca su dibujo. Sin letras: solo el oído.</p>
      <ImagenesGame palabras={palabras} />
    </main>
  )
}
