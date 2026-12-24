"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { ArrowLeft, AudioLines, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"
import { audioSubible } from "@/lib/media/nombre-subida"

type Terr = { id: string; nombre: string; modo: "directo" | "revision"; aprueba: boolean }
type Pendiente = { id: string; forma: string; territorioId: string | null; hablante: string | null; url: string | null }
type Fila = {
  file: File
  escrituras: { id: string; forma: string; spanish: string }[]
  elegidas: string[]
  motivo: string | null
  estado: "pendiente" | "subiendo" | "listo" | "error"
  error?: string
}

/**
 * /revision/audios — subir en lote los audios de un territorio. Cada archivo
 * se llama como la palabra escrita en ese territorio («Kiwe.mp3»); si dos
 * palabras se escriben igual, el mismo audio va a las dos, o se aclara con
 * el español entre paréntesis («Uh (águila).mp3»).
 */
export default function AudiosTerritorioPage() {
  const { status } = useSession()
  const [terrs, setTerrs] = useState<Terr[]>([])
  const [territorioId, setTerritorioId] = useState("")
  const [hablantes, setHablantes] = useState<{ id: string; nombre: string }[]>([])
  const [personaId, setPersonaId] = useState("")
  const [nombreNuevo, setNombreNuevo] = useState("")
  const [filas, setFilas] = useState<Fila[]>([])
  const [pend, setPend] = useState<Pendiente[]>([])
  const [msg, setMsg] = useState("")
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(
    (t: string) =>
      pedir<{ territorios: Terr[]; hablantes: { id: string; nombre: string }[]; pendientes: Pendiente[] }>(
        `/api/revision/audios${t ? `?territorioId=${encodeURIComponent(t)}` : ""}`
      )
        .then((r) => {
          setTerrs(r.territorios)
          setHablantes(r.hablantes)
          setPend(r.pendientes)
          if (!t && r.territorios[0]) setTerritorioId(r.territorios[0].id)
        })
        .catch((e: Error) => setMsg(e.message)),
    []
  )
  useEffect(() => {
    if (status === "authenticated") void cargar(territorioId)
  }, [status, territorioId, cargar])

  const terr = terrs.find((t) => t.id === territorioId)

  async function elegirArchivos(lista: FileList | null) {
    if (!lista?.length || !territorioId) return
    const files = Array.from(lista)
    setMsg("")
    try {
      const r = await pedir<{ plan: { archivo: string; escrituras: Fila["escrituras"]; motivo: string | null }[] }>(
        "/api/revision/audios/plan",
        { method: "POST", body: JSON.stringify({ territorioId, archivos: files.map((f) => f.name) }) }
      )
      setFilas(
        files.map((file, i) => {
          const p = r.plan[i]!
          return { file, escrituras: p.escrituras, elegidas: p.escrituras.map((e) => e.id), motivo: p.motivo, estado: "pendiente" }
        })
      )
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  async function subirTodo() {
    if (!personaId && !nombreNuevo.trim()) {
      setMsg("Escribe o escoge quién habla en los audios.")
      return
    }
    setOcupado(true)
    let ok = 0
    for (let i = 0; i < filas.length; i++) {
      const f = filas[i]!
      if (f.estado === "listo" || f.elegidas.length === 0) continue
      setFilas((prev) => prev.map((x, j) => (j === i ? { ...x, estado: "subiendo" } : x)))
      try {
        const fd = new FormData()
        fd.append("file", await audioSubible(f.file))
        fd.append("territorioId", territorioId)
        const up = await fetch("/api/revision/audios/subir", { method: "POST", body: fd })
        const upData = (await up.json().catch(() => ({}))) as { objectKey?: string; message?: string }
        if (!up.ok || !upData.objectKey) throw new Error(upData.message || "No se pudo subir")
        await pedir("/api/revision/audios/guardar", {
          method: "POST",
          body: JSON.stringify({
            territorioId,
            objectKey: upData.objectKey,
            escrituraIds: f.elegidas,
            hablante: personaId ? { personaId } : { nombre: nombreNuevo.trim() },
          }),
        })
        ok++
        setFilas((prev) => prev.map((x, j) => (j === i ? { ...x, estado: "listo" } : x)))
      } catch (e) {
        setFilas((prev) => prev.map((x, j) => (j === i ? { ...x, estado: "error", error: (e as Error).message } : x)))
      }
    }
    setOcupado(false)
    setMsg(
      terr?.modo === "revision"
        ? `${ok} audios enviados. Quedan en revisión hasta que un representante los apruebe.`
        : `${ok} audios guardados y publicados.`
    )
    void cargar(territorioId)
  }

  async function decidir(id: string, aprobar: boolean) {
    try {
      await pedir(`/api/revision/audios/${id}`, { method: "POST", body: JSON.stringify({ aprobar }) })
      setPend((p) => p.filter((x) => x.id !== id))
    } catch (e) {
      setMsg((e as Error).message)
    }
  }

  if (status === "unauthenticated")
    return <main className="mx-auto max-w-3xl px-4 py-8">Inicia sesión para subir audios.</main>

  const listas = filas.filter((f) => f.elegidas.length > 0 && f.estado !== "listo").length

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <Link href="/revision" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Revisión
      </Link>
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary"><AudioLines className="h-6 w-6" /> Audios del territorio</h1>
        <p className="text-sm text-muted-foreground">
          Llama cada archivo como la palabra escrita en tu territorio (por ejemplo <code>Kiwe.mp3</code>). Si dos palabras se
          escriben igual, el audio va a las dos; para elegir una, agrega el español entre paréntesis: <code>Uh (águila).mp3</code>.
        </p>
      </header>
      {msg && <p role="status" className="rounded-md bg-surface-container-low p-3 text-sm">{msg}</p>}

      {terrs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Para subir audios debes ser colaborador o representante de un territorio.{" "}
          <Link href="/revision/colaborar" className="text-primary underline">Ofrécete como colaborador</Link>.
        </p>
      ) : (
        <section className="space-y-3 rounded-xl border p-4">
          <div className="grid gap-2 sm:grid-cols-3">
            <select aria-label="Territorio" className="h-9 rounded-md border bg-background px-2 text-sm" value={territorioId}
              onChange={(e) => { setTerritorioId(e.target.value); setFilas([]); setPersonaId("") }}>
              {terrs.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
            <select aria-label="Hablante" className="h-9 rounded-md border bg-background px-2 text-sm" value={personaId}
              onChange={(e) => setPersonaId(e.target.value)}>
              <option value="">Hablante nuevo…</option>
              {hablantes.map((h) => <option key={h.id} value={h.id}>{h.nombre}</option>)}
            </select>
            {!personaId && (
              <Input aria-label="Nombre del hablante" placeholder="Nombre de quien habla" value={nombreNuevo} onChange={(e) => setNombreNuevo(e.target.value)} />
            )}
          </div>
          {terr && (
            <p className="text-xs text-muted-foreground">
              {terr.modo === "directo"
                ? "Los audios se publican al guardarlos."
                : "Tus audios quedan en revisión hasta que un representante del territorio los apruebe."}
            </p>
          )}
          <input type="file" accept=".mp3,.wav,.ogg,audio/*" multiple aria-label="Archivos de audio"
            onChange={(e) => void elegirArchivos(e.target.files)} className="block text-sm" />

          {filas.length > 0 && (
            <>
              <ul className="divide-y rounded-lg border text-sm">
                {filas.map((f, i) => (
                  <li key={f.file.name + i} className="flex flex-wrap items-start gap-2 p-2">
                    <span className="w-48 shrink-0 truncate font-mono text-xs" title={f.file.name}>{f.file.name}</span>
                    <div className="min-w-0 flex-1">
                      {f.escrituras.length === 0 ? (
                        <span className="text-amber-700 dark:text-amber-400">✗ {f.motivo}</span>
                      ) : (
                        f.escrituras.map((e) => (
                          <label key={e.id} className="mr-3 inline-flex items-center gap-1">
                            <input type="checkbox" checked={f.elegidas.includes(e.id)} disabled={f.estado === "listo"}
                              onChange={(x) =>
                                setFilas((prev) => prev.map((y, j) => j !== i ? y : {
                                  ...y,
                                  elegidas: x.target.checked ? [...y.elegidas, e.id] : y.elegidas.filter((z) => z !== e.id),
                                }))
                              } />
                            <span lang="pbb" className="font-semibold">{e.forma}</span>
                            <span className="text-muted-foreground">({e.spanish})</span>
                          </label>
                        ))
                      )}
                    </div>
                    <span className="text-xs">
                      {f.estado === "subiendo" ? "Subiendo…" : f.estado === "listo" ? "✓ Listo" : f.estado === "error" ? `✗ ${f.error}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
              <Button onClick={() => void subirTodo()} disabled={ocupado || listas === 0}>
                {ocupado ? "Subiendo…" : `Subir ${listas} audios`}
              </Button>
            </>
          )}
        </section>
      )}

      {pend.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold">Audios por revisar ({pend.length})</h2>
          <ul className="divide-y rounded-xl border text-sm">
            {pend.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 p-2">
                <span lang="pbb" className="font-semibold">{p.forma}</span>
                <span className="text-muted-foreground">{p.territorioId}{p.hablante ? ` · ${p.hablante}` : ""}</span>
                {p.url && <audio controls preload="none" src={p.url} className="h-8" />}
                <span className="ml-auto flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => void decidir(p.id, true)}><Check className="mr-1 h-4 w-4" />Aprobar</Button>
                  <Button size="sm" variant="ghost" onClick={() => void decidir(p.id, false)}><X className="mr-1 h-4 w-4" />Rechazar</Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
