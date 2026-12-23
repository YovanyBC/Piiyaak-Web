import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BotonSonido } from "@/components/boton-sonido"
import { CONSONANTES, GRUPOS, VARIACIONES, VOCALES, VOCALES_BASE } from "@/lib/sonidos"
import { claveForma, palabrasPublicadas } from "@/lib/buscar-palabra"

export const revalidate = 3600

export const metadata: Metadata = {
  title: "Sonidos del Nasa Yuwe: vocales y consonantes | PIIYAAK",
  description: "Tablero de los sonidos del Nasa Yuwe: las 4 vocales con sus 8 variaciones, las consonantes y los grupos de consonantes, con palabras de ejemplo para escuchar.",
}

type Ejemplo = { id: string; nasaYuwe: string; audioUrl: string }

export default async function SonidosPage() {
  const palabras: Ejemplo[] = (await palabrasPublicadas().catch(() => []))
    .filter((w) => !!w.audioUrl)
    .map((w) => ({ id: w.id, nasaYuwe: w.nasaYuwe, audioUrl: w.audioUrl as string }))
  // Para cada sonido, la palabra más corta con audio que lo contiene.
  const ordenadas = [...palabras].sort((a, b) => a.nasaYuwe.length - b.nasaYuwe.length)
  const ejemplo = (sonido: string): Ejemplo | null => {
    const k = claveForma(sonido)
    const w = ordenadas.find((p) => claveForma(p.nasaYuwe).includes(k))
    return w ?? null
  }
  const Celda = ({ sonido }: { sonido: string }) => {
    const e = ejemplo(sonido)
    return (
      <div className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border bg-card p-2 text-center">
        <b className="font-serif text-xl" lang="pbb">
          {sonido}
        </b>
        {e ? <BotonSonido src={e.audioUrl} palabra={e.nasaYuwe} /> : <span className="text-[11px] text-muted-foreground">Sin ejemplo aún</span>}
      </div>
    )
  }
  return (
    <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Diccionario", href: "/diccionario" }, { label: "Sonidos" }]} />
      <h1 className="font-serif text-3xl font-bold text-primary sm:text-4xl">Sonidos del Nasa Yuwe</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Las vocales, consonantes y grupos de consonantes de la variante de Kwẽe Zi&apos;j. Cada sonido trae una palabra del
        diccionario donde aparece, para escucharla y repetirla en voz alta.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">Las grabaciones de cada sonido por separado están en preparación.</p>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold">Vocales</h2>
        <p className="text-sm text-muted-foreground">
          4 vocales con 8 variaciones. En Kwẽe Zi&apos;j las nasales se escriben con virgulilla (ã ẽ ĩ ũ); en otros territorios, con diéresis
          (ä ë ï ü).
        </p>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[40px_repeat(8,1fr)] gap-2">
            <div />
            {VARIACIONES.map((v) => (
              <div key={v} className="text-center text-xs font-medium text-muted-foreground">
                {v}
              </div>
            ))}
            {VOCALES_BASE.map((base, fila) => (
              <div key={base} className="contents">
                <div className="flex items-center justify-center font-serif text-xl font-bold text-primary">{base}</div>
                {VOCALES.slice(fila * 8, fila * 8 + 8).map((s) => (
                  <Celda key={s} sonido={s} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">Consonantes</h2>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {CONSONANTES.map((s) => (
            <Celda key={s} sonido={s} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">Grupos de consonantes</h2>
        <p className="text-sm text-muted-foreground">Combinaciones frecuentes en las palabras del diccionario.</p>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
          {GRUPOS.map((s) => (
            <Celda key={s} sonido={s} />
          ))}
        </div>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        ¿Quieres practicar? Prueba el juego <Link href="/juegos" className="text-primary underline">Escucha</Link> o lee un{" "}
        <Link href="/relatos" className="text-primary underline">relato</Link>.
      </p>
    </main>
  )
}
