import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BotonSonido } from "@/components/boton-sonido"
import { CajaProvider, LetraTablero, SelectorCaja, TextoCaja } from "@/components/sonidos/caja-sonidos"
import { GRUPOS_CONSONANTES, VARIACIONES, VOCALES_BASE } from "@/lib/alfabeto"
import { sonidosConEjemplos, type SonidoVista } from "@/lib/sonidos-db"

export const revalidate = 600

export const metadata: Metadata = {
  title: "Sonidos del Nasa Yuwe: alfabeto, vocales y consonantes | PIIYAAK",
  description:
    "El alfabeto unificado del Nasa Yuwe: 32 vocales (4 timbres con 8 variaciones) y 37 consonantes, con su sonido y una palabra de ejemplo para escuchar.",
}

function Celda({ s }: { s?: SonidoVista; }) {
  if (!s) return null
  return (
    <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-lg border bg-card p-2 text-center">
      <LetraTablero letra={s.id} audio={s.audioUrl} />
      {s.ejemplo?.audioUrl ? (
        <BotonSonido src={s.ejemplo.audioUrl} palabra={s.ejemplo.nasaYuwe} />
      ) : s.ejemplo ? (
        <span className="text-xs" lang="pbb">{s.ejemplo.nasaYuwe}</span>
      ) : (
        <span className="text-[11px] text-muted-foreground">Sin ejemplo aún</span>
      )}
      {s.ejemplo && <span className="text-[11px] text-muted-foreground">{s.ejemplo.spanish}</span>}
    </div>
  )
}

export default async function SonidosPage() {
  const lista = await sonidosConEjemplos().catch(() => [] as SonidoVista[])
  const por = new Map(lista.map((s) => [s.id, s]))
  const conAudio = lista.filter((s) => s.audioUrl).length
  return (
    <CajaProvider>
    <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Diccionario", href: "/diccionario" }, { label: "Sonidos" }]} />
      <h1 className="font-serif text-3xl font-bold text-primary sm:text-4xl">Sonidos del Nasa Yuwe</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        El alfabeto unificado: toca una letra para escuchar su sonido. Debajo va una palabra del diccionario donde aparece, para
        escucharla y repetirla.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        <span>Ver las letras en:</span>
        <SelectorCaja />
        <span>Cada letra tiene un botón para copiarla.</span>
      </div>
      {conAudio < lista.length && (
        <p className="mt-2 text-sm text-muted-foreground">
          Las letras en azul ya tienen grabación; las demás se están grabando.
        </p>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold">Vocales</h2>
        <p className="text-sm text-muted-foreground">
          4 vocales (i, e, a, u) con 8 variaciones: 32 en total. En Kwẽe Zi&apos;j la nasal se escribe con virgulilla (ã) y en la
          nasal larga solo la primera vocal la lleva (ãa); en otros territorios se usa la diéresis (ä).
        </p>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[760px] grid-cols-[40px_repeat(8,1fr)] gap-2">
            <div />
            {VARIACIONES.map((v) => (
              <div key={v.id} className="text-center text-xs font-medium text-muted-foreground">{v.titulo}</div>
            ))}
            {VOCALES_BASE.map((b) => (
              <div key={b} className="contents">
                <div className="flex items-center justify-center font-serif text-xl font-bold text-primary"><TextoCaja texto={b} /></div>
                {VARIACIONES.map((v) => <Celda key={v.id} s={por.get(v.forma(b))} />)}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold">Consonantes</h2>
        <p className="text-sm text-muted-foreground">
          37 consonantes: 19 básicas y 18 palatalizadas. La x después de una consonante indica que se pronuncia palatalizada (tx, çx,
          nx…), y la h, que es aspirada (ph, th, çh, kh).
        </p>
        <div className="mt-4 space-y-6">
          {GRUPOS_CONSONANTES.map((g) => (
            <div key={g.id}>
              <h3 className="font-semibold">{g.titulo}</h3>
              {g.nota && <p className="text-sm text-muted-foreground">{g.nota}</p>}
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {g.sonidos.map((c) => <Celda key={c} s={por.get(c)} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        Alfabeto según la ortografía normalizada del Nasa Yuwe (Gramática descriptiva básica del Nasa Yuwe, Rocío Nieves Oviedo).
        ¿Quieres practicar? Prueba el juego <Link href="/juegos/homofonos" className="text-primary underline">Homófonos</Link> o lee un{" "}
        <Link href="/relatos" className="text-primary underline">relato</Link>.
      </p>
    </main>
    </CajaProvider>
  )
}
