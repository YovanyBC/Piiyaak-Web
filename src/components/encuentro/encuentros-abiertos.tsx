"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight } from "lucide-react"
import { pedir } from "@/components/revision/textos"

type Abierto = { id: string; titulo: string | null; territorio: string; fichas: number }

/** Aviso para entrar al encuentro que esté abierto. Si no hay, no se muestra nada. */
export function EncuentrosAbiertos() {
  const [l, setL] = useState<Abierto[]>([])
  useEffect(() => {
    pedir<{ encuentros: Abierto[] }>("/api/encuentros").then((r) => setL(r.encuentros)).catch(() => {})
  }, [])
  return l.map((e) => (
    <Link key={e.id} href={`/encuentro/${e.id}`} className="flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-montana px-5 py-3 text-crema">
      <span>
        <span className="block font-semibold">{e.titulo ?? `Encuentro de ${e.territorio}`}</span>
        <span className="text-sm">{`${e.fichas} palabras para revisar`}</span>
      </span>
      <ArrowRight className="h-5 w-5" aria-hidden />
    </Link>
  ))
}
