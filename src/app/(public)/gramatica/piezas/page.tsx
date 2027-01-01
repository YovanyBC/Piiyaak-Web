"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"

type Morfema = {
  id: string
  forma: string
  formaCorta: string | null
  tipo: string
  rasgo: string
  significado: string
  territorioId: string | null
  fichaId: string | null
  ejemplo: string | null
  estado: string
}
type Grupo = { id: string; nombre: string; explicacion: string; morfemas: Morfema[] }

type EjemploCorto = { id: string; lenta: string; rapida: string | null; es: string }

/** Frases del sitio que usan esta pieza (se cargan al tocar). */
function EjemplosDePieza({ id }: { id: string }) {
  const [abierto, setAbierto] = useState(false)
  const [lista, setLista] = useState<EjemploCorto[] | null>(null)
  const abrir = () => {
    setAbierto((a) => !a)
    if (lista === null)
      Promise.resolve()
        .then(() => fetch(`/api/ejemplos?morfema=${encodeURIComponent(id)}`))
        .then((r) => (r?.ok ? r.json() : { ejemplos: [] }))
        .then((d: { ejemplos?: EjemploCorto[] }) => setLista(d.ejemplos ?? []))
        .catch(() => setLista([]))
  }
  return (
    <span className="basis-full text-xs">
      <button type="button" onClick={abrir} aria-expanded={abierto} className="text-primary underline underline-offset-2">
        {abierto ? "Ocultar frases" : "Frases con esta pieza"}
      </button>
      {abierto && (
        <span className="mt-1 block">
          {lista === null ? (
            "Cargando…"
          ) : lista.length === 0 ? (
            <span className="text-muted-foreground">Aún no hay frases enlazadas a esta pieza.</span>
          ) : (
            lista.map((e) => (
              <span key={e.id} className="block">
                <span lang="pbb" className="font-medium">{e.rapida ?? e.lenta}</span>
                {e.rapida && <span lang="pbb" className="text-muted-foreground"> ({e.lenta})</span>} — {e.es}
              </span>
            ))
          )}
        </span>
      )}
    </span>
  )
}

const guion = (m: Morfema) => (m.tipo === "prefijo" ? `${m.forma}-` : m.tipo === "circunfijo" ? m.forma : `-${m.forma}`)

/** /gramatica/piezas — Sufijos y prefijos: qué significa cada pieza y dónde aparece. */
export default function PiezasPage() {
  const [grupos, setGrupos] = useState<Grupo[] | null>(null)
  const [soloWila, setSoloWila] = useState(false)
  useEffect(() => {
    fetch("/api/gramatica/morfemas")
      .then((r) => r.json())
      .then((d: { grupos?: Grupo[] }) => setGrupos(d.grupos ?? []))
      .catch(() => setGrupos([]))
  }, [])

  // Al llegar desde una palabra (#p-…), la pieza ya está cargada cuando se busca.
  useEffect(() => {
    if (grupos && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "center" })
  }, [grupos])

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Sufijos y prefijos" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">Sufijos y prefijos</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        En Nasa Yuwe muchas ideas se dicen agregando piezas a la palabra: quién lo hace, cuándo, si se niega, si es una orden o el
        lugar. Aquí está cada pieza con su significado. Las marcadas con <b>Kwẽe Zi&apos;j</b> son propuestas del equipo PIIYAAK para
        esa variante; las demás vienen del material general y pueden cambiar según el territorio. Todo está pendiente de validación con la comunidad.
      </p>
      <p className="mt-2 text-sm">
        <Link href="/gramatica/formar" className="font-medium text-primary underline underline-offset-2">
          Prueba a formar palabras con estas piezas →
        </Link> ·{" "}
        <Link href="/gramatica/verbos" className="font-medium text-primary underline underline-offset-2">
          Cómo se forman los verbos
        </Link>{" "}
        ·{" "}
        <Link href="/gramatica/territorios" className="font-medium text-primary underline underline-offset-2">
          Los sufijos en cada territorio
        </Link>
      </p>
      <section aria-labelledby="genero" className="mt-5 rounded-xl border bg-muted/30 p-4 text-sm leading-relaxed">
        <h2 id="genero" className="font-sans text-lg font-bold">
          ¿Masculino o femenino?
        </h2>
        <p className="mt-1">
          La mayoría de las palabras en Nasa Yuwe <b>no tienen género</b>: <span lang="pbb">Misx</span> es gato o gata,{" "}
          <span lang="pbb">Talx</span> es flaco o flaca, <span lang="pbb">Luuçx</span> es niño o niña. Por eso en el diccionario se traducen con las
          dos formas.
        </p>
        <p className="mt-1">
          Si hace falta decirlo, se agrega <span lang="pbb">u&apos;y</span> (mujer, hembra) o <span lang="pbb">pihç</span> (hombre, macho). Con animales
          y personas va después: <span lang="pbb">Misx u&apos;y</span> (gata), <span lang="pbb">Misx pihç</span> (gato). Con cualidades va primero la
          persona: <span lang="pbb">U&apos;y talx</span> (mujer flaca), <span lang="pbb">Pihç talx</span> (hombre flaco).
        </p>
        <p className="mt-1 text-muted-foreground">
          Sí dependen de quién habla <span lang="pbb">Anx</span> (yo, lo dice un hombre) y <span lang="pbb">U&apos;w</span> (yo, lo dice una mujer), y
          las palabras de la familia (<Link href="/parentesco" className="underline underline-offset-2">ver La familia</Link>). Las combinaciones son
          propuestas hasta que se graben o validen.
        </p>
      </section>
      <label className="mt-3 inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={soloWila} onChange={(e) => setSoloWila(e.target.checked)} />
        Ver solo lo de Kwẽe Zi&apos;j
      </label>

      {!grupos ? (
        <Skeleton className="mt-6 h-64" />
      ) : grupos.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">Pronto estarán aquí las piezas de la gramática.</p>
      ) : (
        <div className="mt-6 space-y-6">
          {grupos.map((g) => {
            const lista = soloWila ? g.morfemas.filter((m) => m.territorioId === "wila") : g.morfemas
            if (lista.length === 0) return null
            return (
              <section key={g.id} aria-labelledby={`g-${g.id}`}>
                <h2 id={`g-${g.id}`} className="font-sans text-lg font-bold">
                  {g.nombre}
                </h2>
                <p className="text-sm text-muted-foreground">{g.explicacion}</p>
                <ul className="mt-2 divide-y rounded-xl border">
                  {lista.map((m) => (
                    <li key={m.id} id={`p-${m.id}`} className="scroll-mt-24 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2">
                      <span lang="pbb" className="min-w-20 font-mono text-base font-semibold text-primary">
                        {guion(m)}
                        {m.formaCorta ? <span className="text-sm font-normal text-muted-foreground"> / -{m.formaCorta}</span> : null}
                      </span>
                      <span className="flex-1 text-sm">{m.significado}</span>
                      {m.territorioId === "wila" && (
                        <span className="rounded-full bg-amber-100 px-2 py-px text-2xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">Kwẽe Zi&apos;j</span>
                      )}
                      {(m.ejemplo || m.fichaId) && (
                        <span className="basis-full text-xs text-muted-foreground">
                          {m.ejemplo && (
                            <>
                              Ejemplo: <span lang="pbb">{m.ejemplo}</span>
                            </>
                          )}
                          {m.fichaId && (
                            <>
                              {m.ejemplo ? " · " : ""}
                              <Link href={`/palabra/${m.fichaId}`} className="underline underline-offset-2">
                                Ver ficha y frases de ejemplo
                              </Link>
                            </>
                          )}
                        </span>
                      )}
                      <EjemplosDePieza id={m.id} />
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </main>
  )
}
