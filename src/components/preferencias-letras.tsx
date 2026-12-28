"use client"

import { SelectorCaja } from "@/components/sonidos/caja-sonidos"
import { usePreferenciaCaja, verForma } from "@/lib/preferencias-caja"
import { cambiarCaja } from "@/lib/mayusculas"

const EJEMPLO = "Kwẽe Zi'j"

export function PreferenciasLetras() {
  const [palabras] = usePreferenciaCaja("palabras")
  const [sonidos] = usePreferenciaCaja("sonidos")
  return (
    <div className="mt-6 space-y-4">
      <section className="rounded-xl border p-4">
        <h2 className="font-bold">Palabras en fichas y vistas previas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Así se ven y se copian las formas en Nasa Yuwe. «Aa» las deja como están escritas.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <SelectorCaja ambito="palabras" etiqueta="Ver las palabras en" />
          <span className="text-sm">
            Ejemplo: <b lang="pbb">{verForma(EJEMPLO, palabras)}</b>
          </span>
        </div>
      </section>
      <section className="rounded-xl border p-4">
        <h2 className="font-bold">Letras en Sonidos</h2>
        <p className="mt-1 text-sm text-muted-foreground">Cómo se ven y se copian las letras del tablero de sonidos.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <SelectorCaja ambito="sonidos" />
          <span className="text-sm">
            Ejemplo: <b lang="pbb">{cambiarCaja("ç", sonidos)} {cambiarCaja("ẽ", sonidos)} {cambiarCaja("kh", sonidos)}</b>
          </span>
        </div>
      </section>
    </div>
  )
}
