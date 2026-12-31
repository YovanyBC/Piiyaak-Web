import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { EQUIVALENCIAS, comparar, type Celda, type Equivalencia } from "@/lib/gramatica/equivalencias"
import { GRUPOS } from "@/lib/gramatica/morfemas-base"

export const metadata: Metadata = {
  title: "Los sufijos en cada territorio",
  description: "La misma idea en Kwẽe Zi'j, Tierradentro y Uswal Çxhab (Caldono): qué sufijo usa cada territorio, con ejemplos y su fuente.",
  alternates: { canonical: "/gramatica/territorios" },
}

const conGuion = (f: string) => (f === "" ? "sin marca" : /[-…]/.test(f) ? f : `-${f}`)

function Lado({ celda, titulo, vacio }: { celda: Celda | null; titulo: string; vacio: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted-foreground">{titulo}</dt>
      {celda ? (
        <dd>
          <span lang="pbb" className="font-mono text-base font-semibold text-primary">
            {conGuion(celda.forma)}
          </span>
          {celda.corta && <span lang="pbb" className="font-mono text-sm text-muted-foreground"> / -{celda.corta} (tras vocal)</span>}
          {(celda.ejemplo || celda.pag) && (
            <span className="block text-xs text-muted-foreground">
              {celda.ejemplo}
              {celda.pag && `${celda.ejemplo ? " " : ""}(pág ${celda.pag})`}
            </span>
          )}
        </dd>
      ) : (
        <dd className="text-sm text-muted-foreground">{vacio}</dd>
      )}
    </div>
  )
}

const nombres = (l: Equivalencia[]) => l.map((e) => e.significado).join("; ")

/** /gramatica/territorios — La misma pieza en cada territorio. */
export default function TerritoriosGramaticaPage() {
  const r = comparar()
  return (
    <main id="contenido" className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Sufijos y prefijos", href: "/gramatica/piezas" }, { label: "En cada territorio" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">Los sufijos en cada territorio</h1>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
        La misma idea se dice con piezas distintas según el territorio. Ninguna es la única correcta. Kwẽe Zi&apos;j viene del equipo
        PIIYAAK; Uswal Çxhab, de la <i>Gramática descriptiva básica del nasa yuwe</i> (Rocío Nieves Oviedo, 2018); Tierradentro, de los
        ejemplos del <i>Diccionario Nasa Yuwe – Castellano</i> (2005). Es una comparación por revisar con hablantes de cada territorio.
      </p>
      <div className="mt-6 space-y-8">
        {GRUPOS.map((g) => {
          const filas = EQUIVALENCIAS.filter((e) => e.grupo === g.id)
          if (!filas.length) return null
          return (
            <section key={g.id} aria-labelledby={`t-${g.id}`}>
              <h2 id={`t-${g.id}`} className="font-sans text-lg font-bold">
                {g.nombre}
              </h2>
              <ul className="mt-2 divide-y rounded-xl border">
                {filas.map((e) => (
                  <li key={e.id} className="px-4 py-3">
                    <h3 className="font-sans text-sm font-semibold">{e.significado}</h3>
                    <dl className="mt-1 grid gap-3 sm:grid-cols-3">
                      <Lado celda={e.wila} titulo="Kwẽe Zi'j" vacio="Por averiguar" />
                      <Lado celda={e.tierradentro} titulo="Tierradentro" vacio={e.caldono ? "Sin ejemplo; se usa la de Uswal Çxhab" : "Sin ejemplo"} />
                      <Lado celda={e.caldono} titulo="Uswal Çxhab" vacio="No está en el libro" />
                    </dl>
                    {e.nota && <p className="mt-1.5 text-xs text-muted-foreground">{e.nota}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <section aria-labelledby="falta" className="mt-8 rounded-xl border bg-muted/30 p-4 text-sm leading-relaxed">
        <h2 id="falta" className="font-sans text-lg font-bold">
          Lo que falta por averiguar
        </h2>
        <p className="mt-1">
          <b>En el libro y aún no en Kwẽe Zi&apos;j:</b> {nombres(r.faltanEnKwe)}.
        </p>
        <p className="mt-2">
          <b>En Kwẽe Zi&apos;j y no en el libro:</b> {nombres(r.soloKwe)}.
        </p>
        <p className="mt-2">
          <b>Solo en el diccionario de Tierradentro:</b> {nombres(r.soloTierradentro)}.
        </p>
      </section>
      <p className="mt-6 text-sm">
        <Link href="/gramatica/piezas" className="font-medium text-primary underline underline-offset-2">
          Sufijos y prefijos
        </Link>{" "}
        ·{" "}
        <Link href="/fuentes" className="font-medium text-primary underline underline-offset-2">
          Fuentes
        </Link>
      </p>
    </main>
  )
}
