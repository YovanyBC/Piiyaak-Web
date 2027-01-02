"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { ArrowLeft, ArrowRight, CloudOff, SkipForward } from "lucide-react"
import { AuthModal } from "@/components/auth-modal"
import { anotar, enviarCola, leerCola } from "@/components/encuentro/cola"
import { campoTexto, Parte } from "@/components/encuentro/parte"
import { EscucharPalabra } from "@/components/escuchar-palabra"
import { FranjaChumbe } from "@/components/patron-bordes"
import { pedir } from "@/components/revision/textos"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Aporte } from "@/lib/fichas/aportes"

type Ficha = { id: string; nasa: string; espanol: string; dibujoUrl: string | null; audioUrl: string | null; contexto: string | null; mio: Aporte | null }
type Encuentro = { id: string; titulo: string | null; territorio: string; lugar: string | null; abierto: boolean; fichas: Ficha[] }

const VACIO: Aporte = { dibujo: null, nasa: null, espanol: null, formaSugerida: null, espanolSugerido: null, comentarioDibujo: null, comentarioNasa: null, comentarioEspanol: null, contexto: null, omitida: false }

/**
 * /encuentro/[id] — Cada participante revisa las palabras en su celular, una
 * por pantalla: dibujo, Nasa Yuwe, español y lo que sabe de ella.
 */
export default function EncuentroPage() {
  const { id } = useParams<{ id: string }>()
  const { status, data: sesion } = useSession()
  const persona = (sesion?.user as { id?: string } | undefined)?.id ?? ""
  const [correo, setCorreo] = useState(false)
  const [e, setE] = useState<Encuentro | null>(null)
  const [mios, setMios] = useState<Record<string, Aporte>>({})
  const [i, setI] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [quedan, setQuedan] = useState(0)
  const arriba = useRef<HTMLDivElement>(null)

  const enviar = useCallback(async () => {
    const r = await enviarCola(id, persona)
    setQuedan(r.quedan)
    setError(r.aviso)
  }, [id, persona])

  useEffect(() => {
    if (status !== "authenticated" || !persona) return
    let vivo = true
    pedir<Encuentro>(`/api/encuentros/${id}`)
      .then((r) => {
        if (!vivo) return
        const m = { ...Object.fromEntries(r.fichas.flatMap((f) => (f.mio ? [[f.id, f.mio]] : []))), ...leerCola(id, persona) }
        setE(r)
        setMios(m)
        // Sigue donde iba: la primera palabra que no ha revisado.
        const sigue = r.fichas.findIndex((f) => !m[f.id])
        setI(Object.keys(m).length === 0 ? null : sigue === -1 ? r.fichas.length : sigue)
        void enviar()
      })
      .catch((x: Error) => vivo && setError(x.message))
    return () => {
      vivo = false
    }
  }, [id, status, persona, enviar])

  useEffect(() => {
    const f = () => void enviar()
    window.addEventListener("online", f)
    return () => window.removeEventListener("online", f)
  }, [enviar])

  const hechas = useMemo(() => e?.fichas.filter((f) => mios[f.id]).length ?? 0, [e, mios])

  const ir = (n: number) => {
    setI(n)
    arriba.current?.scrollIntoView({ block: "start" })
  }

  if (status === "unauthenticated")
    return (
      <main className="mx-auto max-w-md space-y-5 px-4 py-10 text-center">
        <h1 className="font-serif text-3xl font-bold text-primary">Encuentro PIIYAAK</h1>
        <p>Entre con su cuenta para revisar las palabras. Su nombre queda junto a lo que responda y solo lo ve el equipo.</p>
        <Button className="min-h-12 w-full" onClick={() => void signIn("google", { callbackUrl: window.location.href })}>Entrar con Google</Button>
        <Button variant="outline" className="min-h-12 w-full" onClick={() => setCorreo(true)}>Entrar con correo</Button>
        {correo && <AuthModal open onOpenChange={(o) => !o && setCorreo(false)} initialMode="login" />}
      </main>
    )
  if (!e) return <main className="mx-auto max-w-md px-4 py-6">{error ? <p role="alert">{error}</p> : <Skeleton className="h-96 rounded-3xl" />}</main>

  const total = e.fichas.length
  if (i === null)
    return (
      <main className="mx-auto max-w-md space-y-5 px-4 py-8 text-center">
        <FranjaChumbe className="rounded-full" />
        <h1 className="font-serif text-3xl font-bold text-primary">{e.titulo ?? `Encuentro de ${e.territorio}`}</h1>
        <p className="text-lg">{`${total} palabras para revisar juntos`}</p>
        <ul className="space-y-2 rounded-3xl border bg-card p-5 text-left">
          <li>1. Mire el dibujo, la palabra y el español.</li>
          <li>2. Toque «Está bien» o «Cambiar».</li>
          <li>3. Cuente lo que sabe de la palabra.</li>
        </ul>
        <p className="text-sm text-muted-foreground">Si no está seguro, omítala. Puede volver después.</p>
        {!e.abierto && <p role="status" className="text-sm font-medium">Vista previa: todavía no está abierto y no se guardan respuestas.</p>}
        <Button className="min-h-14 w-full rounded-full text-lg" disabled={!total} onClick={() => ir(0)}>Empezar</Button>
      </main>
    )

  if (i >= total) {
    const cambios = Object.values(mios).filter((a) => [a.dibujo, a.nasa, a.espanol].includes("CAMBIAR")).length
    const omitidas = e.fichas.map((f, n) => [f, n] as const).filter(([f]) => mios[f.id]?.omitida || !mios[f.id])
    return (
      <main ref={arriba} className="mx-auto max-w-md space-y-5 px-4 py-8 text-center">
        <FranjaChumbe className="rounded-full" />
        <h1 className="font-serif text-3xl font-bold text-primary">¡Gracias por su palabra!</h1>
        <p>{`Revisó ${total - omitidas.length} de ${total} palabras y sugirió cambios en ${cambios}.`}</p>
        {quedan > 0 && <p role="status" className="text-sm">{`${quedan} sin enviar. Se envían solas cuando vuelva la señal.`}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {omitidas.length > 0 && (
          <section className="rounded-3xl border bg-card p-4 text-left">
            <h2 className="font-semibold">Palabras que omitió</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {omitidas.map(([f, n]) => (
                <button key={f.id} type="button" lang="pbb" className="min-h-11 rounded-full border px-4 font-semibold" onClick={() => ir(n)}>{f.nasa}</button>
              ))}
            </div>
          </section>
        )}
        <Button variant="outline" className="min-h-12 w-full rounded-full" onClick={() => ir(0)}>Ver mis respuestas</Button>
      </main>
    )
  }

  const f = e.fichas[i]
  const a = mios[f.id] ?? VACIO
  const pon = (c: Partial<Aporte>) => setMios((m) => ({ ...m, [f.id]: { ...(m[f.id] ?? VACIO), omitida: false, ...c } }))
  const algo = !!(a.dibujo || a.nasa || a.espanol || a.comentarioDibujo || a.comentarioNasa || a.comentarioEspanol || a.contexto)
  const seguir = (omitir: boolean) => {
    const final = omitir ? { ...VACIO, omitida: true } : a
    setMios((m) => ({ ...m, [f.id]: final }))
    if (e.abierto) {
      anotar(id, persona, f.id, final)
      setQuedan((n) => Math.max(n, 1))
      void enviar()
    }
    ir(i + 1)
  }

  return (
    <main ref={arriba} className="mx-auto max-w-md px-4 pb-32 pt-4">
      <div className="mb-3 flex items-center gap-3">
        <button type="button" aria-label="Palabra anterior" disabled={i === 0} className="flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-30" onClick={() => ir(i - 1)}>
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <div role="progressbar" aria-label="Palabras revisadas" aria-valuenow={hechas} aria-valuemin={0} aria-valuemax={total} className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-amarillo-tierra transition-[width]" style={{ width: `${((i + 1) / total) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums">{`${i + 1}/${total}`}</span>
      </div>
      {quedan > 0 && !error && (
        <p role="status" className="mb-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground"><CloudOff className="h-4 w-4" aria-hidden />Guardado en el celular. Se envía cuando haya señal.</p>
      )}
      {error && <p role="alert" className="mb-2 text-center text-sm text-destructive">{error}</p>}
      <div key={f.id} className="space-y-3">
        {f.dibujoUrl && (
          <Parte nombre="el dibujo" voto={a.dibujo} onVoto={(v) => pon({ dibujo: v })} comentario={a.comentarioDibujo} onComentario={(t) => pon({ comentarioDibujo: t || null })}>
            <img src={f.dibujoUrl} alt={`Dibujo de ${f.espanol}`} className="mx-auto aspect-square w-full max-w-72 rounded-2xl bg-crema object-contain" />
          </Parte>
        )}
        <Parte
          nombre="la palabra en Nasa Yuwe"
          voto={a.nasa}
          onVoto={(v) => pon({ nasa: v, ...(v === "CAMBIAR" ? {} : { formaSugerida: null }) })}
          comentario={a.comentarioNasa}
          onComentario={(t) => pon({ comentarioNasa: t || null })}
          sugerencia={{ valor: a.formaSugerida, onCambio: (t) => pon({ formaSugerida: t || null }), etiqueta: "¿Cómo se escribe o se dice?", nasa: true }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nasa Yuwe</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p lang="pbb" className="min-w-0 break-words font-serif text-4xl font-bold text-primary">{f.nasa}</p>
            {f.audioUrl && <div><EscucharPalabra key={f.id} src={f.audioUrl} palabra={f.nasa} /></div>}
          </div>
        </Parte>
        <Parte
          nombre="el español"
          voto={a.espanol}
          onVoto={(v) => pon({ espanol: v, ...(v === "CAMBIAR" ? {} : { espanolSugerido: null }) })}
          comentario={a.comentarioEspanol}
          onComentario={(t) => pon({ comentarioEspanol: t || null })}
          sugerencia={{ valor: a.espanolSugerido, onCambio: (t) => pon({ espanolSugerido: t || null }), etiqueta: "¿Cómo sería en español?" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Español</p>
          <p className="mt-1 break-words text-2xl font-semibold">{f.espanol}</p>
        </Parte>
        <section className="rounded-3xl border-2 border-amarillo-tierra bg-card p-4">
          <label className="block">
            <span className="font-serif text-xl font-bold text-primary">¿Qué sabe de esta palabra?</span>
            <span className="mt-1 block text-sm text-muted-foreground">Cuándo se usa, de dónde viene, lo que cuentan los mayores.</span>
            <textarea rows={4} className={`${campoTexto} mt-3`} value={a.contexto ?? ""} onChange={(x) => pon({ contexto: x.target.value || null })} />
          </label>
          {f.contexto && (
            <details className="mt-2 text-sm">
              <summary className="min-h-11 cursor-pointer py-2 font-medium">Lo que ya dice la ficha</summary>
              <p>{f.contexto}</p>
            </details>
          )}
        </section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md gap-3 px-4 py-3">
          <Button variant="outline" className="min-h-14 flex-1 rounded-full text-base" onClick={() => seguir(true)}>
            <SkipForward className="h-5 w-5" aria-hidden />Omitir
          </Button>
          <Button className="min-h-14 flex-[1.6] rounded-full text-base" disabled={!algo} onClick={() => seguir(false)}>
            {i + 1 === total ? "Terminar" : "Siguiente"}<ArrowRight className="h-5 w-5" aria-hidden />
          </Button>
        </div>
      </div>
    </main>
  )
}
