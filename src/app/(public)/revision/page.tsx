"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Plus, Users, Vote, AudioLines, MessageSquareQuote } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { BarraVotos } from "@/components/revision/barra-votos"
import { SugerirCambio } from "@/components/revision/sugerir-cambio"
import { EncuentrosAbiertos } from "@/components/encuentro/encuentros-abiertos"
import { RevisionSinSesion } from "@/components/revision/revision-sin-sesion"
import { DECISION, ESTADO, describe, fecha, pedir, type Contenido } from "@/components/revision/textos"

type Item = {
  id: string
  tipo: string
  estado: string
  territorio: string | null
  territorioId: string | null
  creadoEn: string
  autor: string
  esMia: boolean
  ficha: { id: string | null; spanish: string; nasaYuwe: string; illustrationUrl: string | null } | null
  contenido: Contenido
  votos: { aFavor: number; emitidos: number; porcentajeAFavor: number; faltanVotos: number; aprobada: boolean }
  miVoto: string | null
  puedoVotar: boolean
}

type Opciones = { territorios: { id: string; corto: string }[]; represento: string[]; puedoSugerir?: boolean }

const FILTROS = [
  { id: "pendientes", texto: "Por votar" },
  { id: "abiertas", texto: "Todas en votación" },
  { id: "mias", texto: "Mis sugerencias" },
  { id: "aprobadas", texto: "Aprobadas" },
  { id: "casos", texto: "Casos por revisar" },
] as const

type Caso = { clave: string; titulo: string; ayuda: string; detalle: string; fichas: { id: string; nasaYuwe: string; spanish: string }[] }
type Filtro = (typeof FILTROS)[number]["id"]

/**
 * /revision — Bandeja de la revisión comunitaria. Cualquier persona con
 * sesión puede ver y proponer; solo votan los representantes elegidos por
 * su territorio, y nada se publica sin el 75 % de los votos.
 */
export default function RevisionPage() {
  const { status } = useSession()
  const [opciones, setOpciones] = useState<Opciones | null>(null)
  const [filtro, setFiltro] = useState<Filtro>("abiertas")
  const [territorio, setTerritorio] = useState("")
  const [items, setItems] = useState<Item[] | null>(null)
  const [casos, setCasos] = useState<Caso[] | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (status !== "authenticated") return
    pedir<Opciones>("/api/revision/opciones")
      .then((o) => {
        setOpciones(o)
        if (o.represento.length) setFiltro("pendientes")
      })
      .catch((e: Error) => setError(e.message))
  }, [status])

  const cargar = useCallback(async () => {
    setItems(null)
    if (filtro === "casos") {
      try {
        setCasos((await pedir<{ casos: Caso[] }>("/api/revision/casos")).casos)
      } catch (e) {
        setError((e as Error).message)
      }
      setItems([])
      return
    }
    const q = new URLSearchParams()
    if (territorio) q.set("territorio", territorio)
    if (filtro === "pendientes") q.set("pendientes", "1")
    if (filtro === "mias") {
      q.set("mias", "1")
      q.set("estado", "TODAS")
    }
    if (filtro === "aprobadas") q.set("estado", "APROBADA")
    try {
      const r = await pedir<{ items: Item[] }>(`/api/revision/sugerencias?${q}`)
      setItems(r.items)
    } catch (e) {
      setError((e as Error).message)
      setItems([])
    }
  }, [filtro, territorio])

  useEffect(() => {
    if (status === "authenticated" && opciones) void cargar()
  }, [status, opciones, cargar])

  if (status === "loading") return <main className="container mx-auto px-4 py-8"><Skeleton className="h-40" /></main>
  if (status !== "authenticated") return <RevisionSinSesion />

  const soyRepresentante = !!opciones?.represento.length
  return (
    <main className="container mx-auto max-w-4xl px-4 py-6 space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Revisión comunitaria</h1>
          <p className="text-sm text-muted-foreground">
            Nadie publica solo: cada cambio necesita el 75 % de los votos de los representantes del territorio.
            {soyRepresentante
              ? " Eres representante, puedes votar."
              : opciones?.puedoSugerir
                ? " Puedes proponer cambios; votan los representantes."
                : " Para proponer cambios, ofrécete como colaborador."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/revision/talleres"><Users className="mr-1 h-4 w-4" />Talleres</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/revision/ejemplos"><MessageSquareQuote className="mr-1 h-4 w-4" />Ejemplos</Link>
          </Button>
          {opciones?.puedoSugerir && (
            <Button asChild size="sm" variant="outline">
              <Link href="/revision/audios"><AudioLines className="mr-1 h-4 w-4" />Audios del territorio</Link>
            </Button>
          )}
          {opciones?.puedoSugerir ? (
            <Button asChild size="sm">
              <Link href="/revision/nueva"><Plus className="mr-1 h-4 w-4" />Proponer ficha nueva</Link>
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link href="/revision/colaborar"><Plus className="mr-1 h-4 w-4" />Ofrecerme como colaborador</Link>
            </Button>
          )}
        </div>
      </header>
      <EncuentrosAbiertos />

      <div className="flex flex-wrap items-center gap-2">
        {FILTROS.filter((f) => f.id !== "pendientes" || soyRepresentante).map((f) => (
          <Button key={f.id} size="sm" variant={filtro === f.id ? "default" : "outline"} onClick={() => setFiltro(f.id)}>
            {f.texto}
          </Button>
        ))}
        <select
          aria-label="Territorio"
          className="ml-auto h-8 rounded-md border bg-background px-2 text-sm"
          value={territorio}
          onChange={(e) => setTerritorio(e.target.value)}
        >
          <option value="">Todos los territorios</option>
          {opciones?.territorios.map((t) => <option key={t.id} value={t.id}>{t.corto}</option>)}
        </select>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {filtro === "casos" ? (
        !casos ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              {casos.length} casos que el diccionario anterior dejó dudosos. Desaparecen solos cuando se resuelven.
              También se pueden llevar a un taller.
            </p>
            <ul className="space-y-2">
              {casos.map((c) => (
                <li key={c.clave} className="rounded-lg border p-3 space-y-1">
                  <p className="font-medium">{c.titulo}</p>
                  <p className="text-xs text-muted-foreground">{c.ayuda}</p>
                  <ul className="text-sm">
                    {c.fichas.map((f) => (
                      <li key={f.id} className="flex flex-wrap items-center gap-2">
                        <span lang="pbb" className="font-semibold">{f.nasaYuwe}</span>
                        <span className="text-muted-foreground">{f.spanish}</span>
                        <SugerirCambio wordId={f.id} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )
      ) : !items ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : items.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {filtro === "pendientes" ? "No tienes propuestas pendientes por votar." : "No hay propuestas aquí."}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => {
            const d = describe(it.tipo, it.contenido)
            return (
              <li key={it.id}>
                <Link href={`/revision/${it.id}`} className="flex gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                  {it.ficha?.illustrationUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.ficha.illustrationUrl} alt="" className="h-16 w-16 rounded-md object-cover shrink-0" />
                  ) : (
                    <div className="h-16 w-16 rounded-md bg-muted shrink-0" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{it.ficha?.nasaYuwe ?? "—"}</span>
                      <span className="text-sm text-muted-foreground">{it.ficha?.spanish}</span>
                      <Badge variant="outline">{it.territorio}</Badge>
                      {it.estado !== "ABIERTA" && <Badge variant="secondary">{ESTADO[it.estado] ?? it.estado}</Badge>}
                      {it.miVoto && <Badge className={DECISION[it.miVoto]?.clase} variant="outline">Tu voto: {DECISION[it.miVoto]?.texto}</Badge>}
                    </div>
                    <p className="text-sm">
                      <span className="font-medium">{d.titulo}</span>
                      {d.antes !== undefined && <> · <span className="line-through text-muted-foreground">{d.antes}</span> → <span>{d.despues}</span></>}
                      {d.antes === undefined && d.despues && <> · {d.despues}</>}
                    </p>
                    {d.nota && <p className="text-xs text-muted-foreground line-clamp-1">{d.nota}</p>}
                    {it.estado === "ABIERTA" && <BarraVotos votos={it.votos} />}
                    <p className="text-xs text-muted-foreground">Propuesta de {it.esMia ? "ti" : it.autor} · {fecha(it.creadoEn)}</p>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
