"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Pause, Volume2 } from "lucide-react"
import { useVerForma } from "@/lib/preferencias-caja"
import type { Pieza } from "@/lib/gramatica/conjugador"
import type { PiezaExplicada } from "@/lib/gramatica/datos"
import { clavePieza, nombrePieza } from "@/lib/gramatica/piezas-verbo"

/** Una palabra parte por parte: qué es cada pieza, su ficha y, si está grabada, cómo suena. */
export function PiezasPalabra({ piezas, explicadas }: { piezas: Pieza[]; explicadas: Record<string, PiezaExplicada> }) {
  const verForma = useVerForma()
  const audio = useRef<HTMLAudioElement | null>(null)
  const turno = useRef(0)
  const [sonando, setSonando] = useState<number | null>(null)
  useEffect(
    () => () => {
      turno.current++
      audio.current?.pause()
    },
    []
  )
  const info = piezas.map((p) => explicadas[clavePieza(p)])
  const conAudio = info.flatMap((x, i) => (x?.audio ? [i] : []))

  const parar = () => {
    turno.current++
    audio.current?.pause()
    setSonando(null)
  }
  /** Suenan una tras otra; las que no están grabadas se saltan. */
  const sonar = async (lista: number[]) => {
    parar()
    const mio = ++turno.current
    for (const i of lista) {
      const a = new Audio(info[i]!.audio!)
      audio.current = a
      setSonando(i)
      const bien = await new Promise<boolean>((fin) => {
        a.onended = () => fin(true)
        a.onerror = () => fin(false)
        a.onpause = () => fin(a.ended)
        a.play().catch(() => fin(false))
      })
      if (mio !== turno.current) return
      if (!bien) break
    }
    if (mio === turno.current) setSonando(null)
  }

  return (
    <div className="my-1.5">
      <ul className="flex flex-wrap items-stretch gap-1.5" aria-label="Partes de la palabra">
        {piezas.map((p, i) => {
          const x = info[i]
          const destino = x?.fichaId ? `/palabra/${x.fichaId}` : x?.morfemaId ? `/gramatica/piezas#p-${x.morfemaId}` : null
          const cara = (
            <>
              <span lang="pbb" className="block font-mono text-sm font-semibold text-foreground">
                {verForma(p.texto)}
              </span>
              <span className="block text-2xs leading-tight text-muted-foreground">{x?.nombre ?? nombrePieza(p)}</span>
            </>
          )
          return (
            <li key={i} className={`flex max-w-36 items-center gap-1 rounded-lg border bg-background px-2 py-1 ${sonando === i ? "border-primary ring-1 ring-primary" : "border-outline-variant/60"}`}>
              {destino ? (
                <Link href={destino} className="hover:underline">
                  {cara}
                </Link>
              ) : (
                <span>{cara}</span>
              )}
              {x?.audio && (
                <button type="button" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-primary hover:bg-muted" aria-label={`Escuchar ${p.texto}`} onClick={() => void sonar([i])}>
                  <Volume2 className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {conAudio.length > 1 && (
        <button type="button" className="mt-1.5 inline-flex min-h-8 items-center gap-1 text-xs font-medium text-primary" onClick={() => (sonando === null ? void sonar(conAudio) : parar())}>
          {sonando === null ? <Volume2 className="h-3.5 w-3.5" aria-hidden /> : <Pause className="h-3.5 w-3.5" aria-hidden />}
          {sonando === null ? "Escuchar parte por parte" : "Parar"}
        </button>
      )}
    </div>
  )
}
