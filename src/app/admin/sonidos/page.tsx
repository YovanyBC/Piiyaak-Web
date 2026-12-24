"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Play, Upload, RotateCcw } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GRUPOS_CONSONANTES, VARIACIONES, VOCALES_BASE, sonidosDe } from "@/lib/alfabeto"
import type { SonidoVista } from "@/lib/sonidos-db"
import { audioSubible } from "@/lib/media/nombre-subida"

type Palabra = { id: string; nasaYuwe: string; spanish: string; audioUrl: string | null }

function sonar(url: string | null | undefined) {
  if (url) void new Audio(url).play().catch(() => {})
}

/** /admin/sonidos — grabación de cada letra y su palabra de ejemplo. */
export default function SonidosAdminPage() {
  const [sonidos, setSonidos] = useState<SonidoVista[]>([])
  const [palabras, setPalabras] = useState<Palabra[]>([])
  const [abierto, setAbierto] = useState<string | null>(null)
  const [msg, setMsg] = useState("")
  const cargar = () =>
    fetch("/api/admin/sonidos").then((r) => r.json()).then((j) => setSonidos(j.sonidos ?? []))
  useEffect(() => {
    void cargar()
    ;(async () => {
      const todas: Palabra[] = []
      for (let p = 1; p < 30; p++) {
        const j = await (await fetch(`/api/admin/words?status=PUBLISHED&pageSize=100&page=${p}`)).json()
        todas.push(...j.words)
        if (p >= j.totalPages) break
      }
      setPalabras(todas)
    })()
  }, [])
  const porId = useMemo(() => new Map(sonidos.map((s) => [s.id, s])), [sonidos])
  const guardar = async (id: string, body: object) => {
    const r = await fetch(`/api/admin/sonidos/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    setMsg(r.ok ? `Guardado: ${id}` : `No se pudo guardar ${id}`)
    await cargar()
  }
  const Celda = ({ id }: { id: string }) => {
    const s = porId.get(id)
    return (
      <button
        type="button"
        onClick={() => setAbierto(id)}
        className={`rounded-lg border p-2 text-center hover:border-primary ${abierto === id ? "border-primary ring-2 ring-primary/30" : ""}`}
      >
        <b className="block font-serif text-xl" lang="pbb">{id}</b>
        <span className={`text-[11px] ${s?.audioUrl ? "text-green-700" : "text-muted-foreground"}`}>
          {s?.audioUrl ? "con audio" : "sin audio"}
        </span>
      </button>
    )
  }
  return (
    <>
      <AdminPageHeader
        title="Sonidos del alfabeto"
        description="Sube la grabación de cada vocal y consonante, y elige la palabra de ejemplo. Si no eliges una, la web sugiere la palabra más corta con audio donde aparece ese sonido."
      />
      {msg && <p className="mb-3 text-sm text-muted-foreground">{msg}</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 font-semibold">Vocales</h2>
            <div className="overflow-x-auto">
              <div className="grid min-w-[640px] grid-cols-8 gap-2">
                {VARIACIONES.map((v) => (
                  <span key={v.id} className="text-center text-xs text-muted-foreground">{v.titulo}</span>
                ))}
                {VOCALES_BASE.flatMap((b) => VARIACIONES.map((v) => <Celda key={v.forma(b)} id={v.forma(b)} />))}
              </div>
            </div>
          </section>
          {GRUPOS_CONSONANTES.map((g) => (
            <section key={g.id}>
              <h2 className="mb-2 font-semibold">{g.titulo}</h2>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{g.sonidos.map((c) => <Celda key={c} id={c} />)}</div>
            </section>
          ))}
        </div>
        {abierto && <Editor key={abierto} id={abierto} s={porId.get(abierto)} palabras={palabras} guardar={guardar} />}
      </div>
    </>
  )
}

function Editor({ id, s, palabras, guardar }: { id: string; s?: SonidoVista; palabras: Palabra[]; guardar: (id: string, b: object) => Promise<void> }) {
  const file = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState("")
  const [subiendo, setSubiendo] = useState(false)
  const candidatas = useMemo(
    () => palabras.filter((p) => sonidosDe(p.nasaYuwe).includes(id) && (!q || (p.nasaYuwe + " " + p.spanish).toLowerCase().includes(q.toLowerCase()))).slice(0, 40),
    [palabras, id, q]
  )
  const subir = async (f: File) => {
    setSubiendo(true)
    const fd = new FormData()
    fd.append("file", await audioSubible(f))
    const r = await fetch("/api/admin/upload-audio", { method: "POST", body: fd })
    const j = await r.json().catch(() => ({}))
    setSubiendo(false)
    if (j.audioUrl) await guardar(id, { audioUrl: j.audioUrl })
  }
  return (
    <aside className="h-fit space-y-4 rounded-xl border bg-card p-4 lg:sticky lg:top-20">
      <h2 className="font-serif text-3xl font-bold text-primary" lang="pbb">{id}</h2>
      <div className="space-y-2">
        <p className="text-sm font-medium">Grabación del sonido</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={!s?.audioUrl} onClick={() => sonar(s?.audioUrl)}>
            <Play className="mr-1 h-4 w-4" /> Escuchar
          </Button>
          <Button size="sm" onClick={() => file.current?.click()} disabled={subiendo}>
            <Upload className="mr-1 h-4 w-4" /> {subiendo ? "Subiendo…" : s?.audioUrl ? "Reemplazar" : "Subir audio"}
          </Button>
          {s?.audioUrl && (
            <Button size="sm" variant="ghost" onClick={() => guardar(id, { audioUrl: null })}>Quitar</Button>
          )}
        </div>
        <input ref={file} type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && subir(e.target.files[0])} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Palabra de ejemplo</p>
        {s?.ejemplo ? (
          <p className="text-sm">
            <b lang="pbb">{s.ejemplo.nasaYuwe}</b> — {s.ejemplo.spanish}{" "}
            <span className="text-muted-foreground">({s.ejemploElegido ? "elegida por el equipo" : "sugerida"})</span>
            {s.ejemplo.audioUrl && (
              <button type="button" className="ml-2 text-primary underline" onClick={() => sonar(s.ejemplo?.audioUrl)}>escuchar</button>
            )}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Aún no hay palabras con audio que tengan este sonido.</p>
        )}
        {s?.ejemploElegido && (
          <Button size="sm" variant="ghost" onClick={() => guardar(id, { ejemploId: null })}>
            <RotateCcw className="mr-1 h-4 w-4" /> Volver a la sugerencia
          </Button>
        )}
        <Input placeholder="Buscar otra palabra con este sonido…" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {candidatas.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 text-sm">
              <span>
                <b lang="pbb">{p.nasaYuwe}</b> — {p.spanish} {p.audioUrl ? "" : <span className="text-muted-foreground">(sin audio)</span>}
              </span>
              <Button size="sm" variant="outline" onClick={() => guardar(id, { ejemploId: p.id })}>Usar</Button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  )
}
