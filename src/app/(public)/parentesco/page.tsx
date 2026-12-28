"use client"

import Link from "next/link"
import { useState } from "react"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { elegirPalabra, FUENTES_PARENTESCO, PARIENTES, TERMINOS, type Dueno, type Sexo } from "@/lib/parentesco"

const boton = (activo: boolean) =>
  `rounded-full border px-3 py-1.5 text-sm ${activo ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`

/** /parentesco — elegir la palabra de un pariente en Kwẽe Zi'j. */
export default function ParentescoPage() {
  const [sexo, setSexo] = useState<Sexo>("hombre")
  const [pariente, setPariente] = useState("hermano")
  const [dueno, setDueno] = useState<Dueno>("mio")
  const r = elegirPalabra(sexo, pariente, dueno)

  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Parentesco" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">La familia en Nasa Yuwe</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        En Nasa Yuwe de Kwẽe Zi&apos;j, para nombrar a un pariente se piensa en tres cosas: si es del mismo sexo de quien habla o del
        contrario, cuál es la relación exacta y de quién es el pariente. Todo está pendiente de revisión con más mayores.
      </p>

      <section className="mt-6 space-y-4 rounded-2xl border p-4" aria-label="Elegir la palabra">
        <div>
          <p className="text-sm font-semibold">1. ¿Quién habla?</p>
          <div className="mt-1 flex gap-2">
            {(["hombre", "mujer"] as Sexo[]).map((s) => (
              <button key={s} type="button" className={boton(sexo === s)} aria-pressed={sexo === s} onClick={() => setSexo(s)}>
                {s === "hombre" ? "Un hombre" : "Una mujer"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold" htmlFor="pariente">
            2. ¿Qué pariente?
          </label>
          <select id="pariente" className="mt-1 block h-10 w-full max-w-md rounded-md border bg-background px-2 text-sm" value={pariente} onChange={(e) => setPariente(e.target.value)}>
            {PARIENTES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <p className="text-sm font-semibold">3. ¿De quién es?</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" className={boton(dueno === "mio")} aria-pressed={dueno === "mio"} onClick={() => setDueno("mio")}>
              Mi, nuestro, tu
            </button>
            <button type="button" className={boton(dueno === "suyo")} aria-pressed={dueno === "suyo"} onClick={() => setDueno("suyo")}>
              Su (de él, ella, ellos) · de ustedes
            </button>
          </div>
        </div>
        <div className="rounded-xl bg-secondary-container/60 p-4" aria-live="polite">
          {r.palabra ? (
            <>
              <p lang="pbb" className="text-3xl font-extrabold text-primary">
                {r.palabra}
              </p>
              <p className="mt-1 text-sm">{r.termino?.relacion}</p>
              {r.termino?.nota && <p className="text-xs text-muted-foreground">{r.termino.nota}</p>}
              <p className="mt-2 text-2xs text-muted-foreground">
                Propuesta (sin validar) · Fuente: {r.termino ? FUENTES_PARENTESCO[r.termino.fuente] : ""}
              </p>
            </>
          ) : (
            <p className="text-sm">{r.aviso}</p>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-sans text-lg font-bold">Todas las palabras</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Relación</th>
                <th className="py-2 pr-3 font-medium">Mi / nuestro / tu</th>
                <th className="py-2 font-medium">Su / de ustedes</th>
              </tr>
            </thead>
            <tbody>
              {TERMINOS.map((t) => (
                <tr key={t.id} className="border-b align-top">
                  <td className="py-2 pr-3">{t.relacion}</td>
                  <td lang="pbb" className="py-2 pr-3 font-semibold text-primary">
                    {t.mio ?? <span className="font-normal text-muted-foreground">sin dato</span>}
                  </td>
                  <td lang="pbb" className="py-2 font-semibold text-primary">
                    {t.suyo ?? <span className="font-normal text-muted-foreground">sin dato</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>La forma con «su» no sale de una regla: a veces cambia la primera letra (Çu&apos;m → Zu&apos;m), a veces no cambia (Penxũw) y a veces es otra palabra (Taaluul → Neesx).</li>
          <li>Aún no hay datos de los tíos por parte de la mamá.</li>
          <li>
            Fuentes: tíos, abuelos, bisabuelos, nietos y bisnietos, {FUENTES_PARENTESCO.mayoras}; hermanos y cuñados, {FUENTES_PARENTESCO.equipo}. Territorio: Kwẽe
            Zi&apos;j.
          </li>
          <li>
            ¿Conoces cómo se dice en tu territorio o tienes un dato que falta? <Link href="/revision" className="underline underline-offset-2">Colabora</Link>.
          </li>
        </ul>
      </section>
    </main>
  )
}
