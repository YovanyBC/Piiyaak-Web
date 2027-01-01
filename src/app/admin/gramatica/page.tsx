"use client"

/**
 * Gramática: clase de cada raíz y formas registradas (lo que dicen los
 * hablantes). El motor solo propone: si no coincide, se avisa y gana el hablante.
 */
import { useEffect, useState } from "react"
import { AlertTriangle, Check } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"
import { EditarVerbo, ImportarVerbos, TerminacionesTerritorio } from "@/components/admin/verbos-territorio"
import type { DatosVerbo } from "@/lib/gramatica/conjugador"

type FichaBuscada = { id: string; spanish: string; nasaYuwe: string }
type Forma = {
  id: string
  forma: string
  significado: string | null
  rasgosTexto: string
  propuestaMotor: string | null
  coincide: boolean | null
  estado: string
  fuente: string | null
}
type Gram = {
  id: string
  codigo: string
  spanish: string
  claseRaiz: string | null
  claseVerbo: string | null
  vocalImperfectivo: string | null
  raizLarga: string | null
  lexicoEstado: string
  escrituras: { id: string; forma: string; territorioId: string | null; principal: boolean; verbo: DatosVerbo | null; formas: Forma[] }[]
}

const sel = "mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
const ESTADO: Record<string, string> = { SEGUN_FUENTE: "Publicada", VALIDADO: "Validada", CAMBIOS_PEDIDOS: "Cambios pedidos", RETIRADO: "Archivada", BORRADOR: "Borrador" }

export default function GramaticaAdminPage() {
  const [q, setQ] = useState("")
  const [res, setRes] = useState<FichaBuscada[]>([])
  const [fichaId, setFichaId] = useState<string | null>(null)
  const [g, setG] = useState<Gram | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!q.trim()) return
    const t = setTimeout(() => {
      pedir<{ fichas: FichaBuscada[] }>(`/api/admin/carga/buscar?q=${encodeURIComponent(q)}&territorio=wila`)
        .then((r) => setRes(r.fichas))
        .catch(() => setRes([]))
    }, 200)
    return () => clearTimeout(t)
  }, [q])

  const cargar = (id: string) =>
    pedir<Gram>(`/api/admin/gramatica/fichas/${id}`)
      .then(setG)
      .catch((e: Error) => setError(e.message))
  useEffect(() => {
    if (fichaId) void cargar(fichaId)
  }, [fichaId])

  return (
    <>
      <AdminPageHeader
        title="Gramática"
        description="Clase de cada raíz y formas registradas. Lo que dice un hablante es lo que vale; el motor de gramática solo propone y avisa cuando no coincide."
      />
      <CargaInicial />
      <section className="mt-6 rounded-lg border p-3">
        <label className="text-xs">
          Buscar la palabra (en español)
          <Input className="mt-1 max-w-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: dormir" />
        </label>
        {q.trim() !== "" && res.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {res.slice(0, 10).map((f) => (
              <li key={f.id}>
                <Button size="sm" variant={fichaId === f.id ? "default" : "outline"} onClick={() => setFichaId(f.id)}>
                  <span lang="pbb">{f.nasaYuwe}</span>&nbsp;— {f.spanish}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
      {g && <FichaGramatica key={g.id} g={g} onCambio={() => fichaId && void cargar(fichaId)} onError={setError} />}
      <ImportarVerbos />
      <TerminacionesTerritorio />
      <EditarMorfemas />
      <ImportarCsv />
    </>
  )
}

function CargaInicial() {
  const [rep, setRep] = useState<string>("")
  const [cargando, setCargando] = useState(false)
  const cargar = async () => {
    setCargando(true)
    try {
      const r = await pedir<Record<string, unknown>>("/api/admin/gramatica/cargar", { method: "POST" })
      setRep(JSON.stringify(r, null, 2))
    } catch (e) {
      setRep((e as Error).message)
    } finally {
      setCargando(false)
    }
  }
  return (
    <details className="rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-medium">Carga inicial (sufijos y prefijos, clase de los verbos y formas de Kwẽe Zi&apos;j)</summary>
      <p className="mt-2 text-xs text-muted-foreground">Se puede repetir sin duplicar: solo agrega lo que falta. Solo administradores.</p>
      <Button className="mt-2" size="sm" onClick={() => void cargar()} disabled={cargando}>
        {cargando ? "Cargando…" : "Cargar"}
      </Button>
      {rep && <pre className="mt-2 max-h-64 overflow-auto rounded bg-muted p-2 text-xs">{rep}</pre>}
    </details>
  )
}

function FichaGramatica({ g, onCambio, onError }: { g: Gram; onCambio: () => void; onError: (m: string) => void }) {
  const [clase, setClase] = useState({ claseRaiz: g.claseRaiz ?? "", claseVerbo: g.claseVerbo ?? "", raizLarga: g.raizLarga ?? "", lexicoEstado: g.lexicoEstado })
  const [ok, setOk] = useState(false)
  const guardar = async () => {
    try {
      await pedir(`/api/admin/gramatica/fichas/${g.id}`, { method: "PATCH", body: JSON.stringify(clase) })
      setOk(true)
      setTimeout(() => setOk(false), 2000)
      onCambio()
    } catch (e) {
      onError((e as Error).message)
    }
  }
  const estadoForma = async (id: string, estado: string) => {
    try {
      await pedir(`/api/admin/gramatica/formas/${id}`, { method: "PATCH", body: JSON.stringify({ estado }) })
      onCambio()
    } catch (e) {
      onError((e as Error).message)
    }
  }
  return (
    <section className="mt-4 space-y-4">
      <div className="rounded-lg border p-3">
        <p className="font-semibold">
          {g.spanish} <span className="text-xs font-normal text-muted-foreground">{g.codigo}</span>
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <label className="text-xs">
            Clase de raíz
            <select className={sel} value={clase.claseRaiz} onChange={(e) => setClase({ ...clase, claseRaiz: e.target.value })}>
              <option value="">—</option>
              <option value="N">N (nombre)</option>
              <option value="VN">VN (verbo y nombre)</option>
              <option value="Q">Q (cualidad)</option>
              <option value="V">V (verbo)</option>
            </select>
          </label>
          <label className="text-xs">
            Clase de verbo
            <select className={sel} value={clase.claseVerbo} onChange={(e) => setClase({ ...clase, claseVerbo: e.target.value })}>
              <option value="">—</option>
              <option value="DESCRIPTIVO">Descriptivo (ser, estar, tener…)</option>
              <option value="ACCION">De acción</option>
            </select>
          </label>
          <label className="text-xs">
            Raíz larga
            <Input className="mt-1 h-9" lang="pbb" value={clase.raizLarga} onChange={(e) => setClase({ ...clase, raizLarga: e.target.value })} placeholder="piiya" />
          </label>
          <label className="text-xs">
            Estado
            <select className={sel} value={clase.lexicoEstado} onChange={(e) => setClase({ ...clase, lexicoEstado: e.target.value })}>
              <option value="BORRADOR">Borrador</option>
              <option value="SEGUN_FUENTE">Propuesta (sin validar)</option>
              <option value="VALIDADO">Validada</option>
              <option value="CAMBIOS_PEDIDOS">Cambios pedidos</option>
            </select>
          </label>
        </div>
        <Button className="mt-2" size="sm" onClick={() => void guardar()}>
          {ok ? <Check className="mr-1 h-4 w-4" /> : null}Guardar clase
        </Button>
      </div>

      {g.escrituras.map((e) => (
        <div key={e.id} className="rounded-lg border p-3">
          <p className="text-sm font-semibold">
            Formas de <span lang="pbb">{e.forma}</span> <span className="text-xs font-normal text-muted-foreground">({e.territorioId ?? "sin territorio"})</span>
          </p>
          {e.formas.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aún no hay formas registradas.</p>
          ) : (
            <ul className="mt-1 divide-y text-sm">
              {e.formas.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                  <b lang="pbb">{f.forma}</b>
                  <span>{f.significado || "—"}</span>
                  {f.rasgosTexto && <span className="text-xs text-muted-foreground">{f.rasgosTexto}</span>}
                  {f.coincide === false && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300" title="Lo dijo un hablante; el motor proponía otra cosa. Vale la del hablante.">
                      <AlertTriangle className="h-3 w-3" /> el motor proponía <span lang="pbb">{f.propuestaMotor}</span>
                    </span>
                  )}
                  <span className="text-2xs text-muted-foreground">{ESTADO[f.estado] ?? f.estado}</span>
                  <span className="ml-auto flex gap-1">
                    {f.estado !== "VALIDADO" && (
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void estadoForma(f.id, "VALIDADO")}>
                        Validar
                      </Button>
                    )}
                    {f.estado !== "RETIRADO" ? (
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void estadoForma(f.id, "RETIRADO")}>
                        Archivar
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void estadoForma(f.id, "SEGUN_FUENTE")}>
                        Recuperar
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {(g.claseVerbo || e.verbo) && e.territorioId && (
            <EditarVerbo
              key={`${e.id}-${JSON.stringify(e.verbo)}-${g.vocalImperfectivo}`}
              fichaId={g.id}
              espanol={g.spanish}
              territorioId={e.territorioId}
              forma={e.forma}
              guardado={e.verbo}
              vocalFicha={g.vocalImperfectivo}
              claseFicha={g.claseVerbo}
              onGuardado={onCambio}
            />
          )}
          <NuevaForma escrituraId={e.id} onCreada={onCambio} onError={onError} />
        </div>
      ))}
    </section>
  )
}

function NuevaForma({ escrituraId, onCreada, onError }: { escrituraId: string; onCreada: () => void; onError: (m: string) => void }) {
  const [forma, setForma] = useState("")
  const [significado, setSignificado] = useState("")
  const [persona, setPersona] = useState("")
  const [dist, setDist] = useState("")
  const [modo, setModo] = useState("")
  const [neg, setNeg] = useState(false)
  const [msg, setMsg] = useState("")
  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault()
    const rasgos: Record<string, unknown> = {}
    if (persona) rasgos.persona = persona
    if (dist) rasgos.dist = dist
    if (modo) rasgos.modo = modo
    if (neg) rasgos.neg = true
    try {
      const r = await pedir<{ coincide: boolean | null; propuestaMotor: string | null }>(`/api/admin/gramatica/fichas/x/formas`, {
        method: "POST",
        body: JSON.stringify({ escrituraId, forma, significado, rasgos: Object.keys(rasgos).length ? rasgos : null }),
      })
      setMsg(r.coincide === false ? `Guardada. Ojo: el motor proponía «${r.propuestaMotor}»; queda la del hablante.` : "Guardada.")
      setForma("")
      setSignificado("")
      onCreada()
    } catch (e) {
      onError((e as Error).message)
    }
  }
  return (
    <form onSubmit={guardar} className="mt-2 grid gap-2 rounded-md border border-dashed p-2 sm:grid-cols-6">
      <Input className="h-9 sm:col-span-1" lang="pbb" value={forma} onChange={(e) => setForma(e.target.value)} placeholder="Forma" aria-label="Forma" />
      <Input className="h-9 sm:col-span-2" value={significado} onChange={(e) => setSignificado(e.target.value)} placeholder="Significado (yo dormí…)" aria-label="Significado" />
      <select className="h-9 rounded-md border bg-background px-2 text-sm" value={persona} onChange={(e) => setPersona(e.target.value)} aria-label="Persona">
        <option value="">Persona —</option>
        <option value="1s">yo</option>
        <option value="2s">tú</option>
        <option value="3s">él / ella</option>
        <option value="1p">nosotros</option>
        <option value="2p">ustedes</option>
        <option value="3p">ellos / ellas</option>
      </select>
      <select className="h-9 rounded-md border bg-background px-2 text-sm" value={dist} onChange={(e) => setDist(e.target.value)} aria-label="Pasado">
        <option value="">Pasado —</option>
        <option value="D1">hace poco</option>
        <option value="D2">hace un tiempo</option>
        <option value="D3">hace mucho</option>
      </select>
      <select className="h-9 rounded-md border bg-background px-2 text-sm" value={modo} onChange={(e) => setModo(e.target.value)} aria-label="Modo">
        <option value="">Modo —</option>
        <option value="IMP">orden</option>
        <option value="PROH">prohibición</option>
        <option value="EXH">invitación</option>
        <option value="FUT">futuro</option>
      </select>
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" checked={neg} onChange={(e) => setNeg(e.target.checked)} /> negación
      </label>
      <div className="flex items-center gap-2 sm:col-span-5">
        <Button type="submit" size="sm" disabled={!forma.trim()}>
          Agregar forma
        </Button>
        {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
      </div>
    </form>
  )
}

function ImportarCsv() {
  const [csv, setCsv] = useState("")
  const [rep, setRep] = useState("")
  const importar = async () => {
    try {
      const r = await pedir<Record<string, unknown>>("/api/admin/gramatica/importar", { method: "POST", body: JSON.stringify({ csv }) })
      setRep(JSON.stringify(r, null, 2))
      setCsv("")
    } catch (e) {
      setRep((e as Error).message)
    }
  }
  return (
    <details className="mt-6 rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-medium">Importar formas desde una hoja (CSV)</summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Pega la hoja con encabezados. Obligatorias: <code>raiz</code>, <code>forma</code>. Opcionales: <code>significado</code>, <code>persona</code> (1s, 2s,
        3s, 1p, 2p, 3p), <code>dist</code> (D1, D2, D3), <code>modo</code> (IMP, PROH, EXH, FUT), <code>neg</code> (sí), <code>fuente</code>. Por ahora,
        formas de Kwẽe Zi&apos;j.
      </p>
      <textarea
        className="mt-2 h-32 w-full rounded-md border bg-background p-2 font-mono text-xs"
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        placeholder={"raiz,forma,significado,persona,dist\ndeh,Dehku'th,yo dormí,1s,D2"}
      />
      <Button size="sm" onClick={() => void importar()} disabled={!csv.trim()}>
        Importar
      </Button>
      {rep && <pre className="mt-2 max-h-64 overflow-auto rounded bg-muted p-2 text-xs">{rep}</pre>}
    </details>
  )
}

type MorfemaAdmin = { id: string; forma: string; formaCorta: string | null; grupo: string; significado: string; ejemplo: string | null; territorioId: string | null; estado: string }

function EditarMorfemas() {
  const [lista, setLista] = useState<MorfemaAdmin[] | null>(null)
  const [filtro, setFiltro] = useState("")
  const cargar = () =>
    pedir<{ morfemas: MorfemaAdmin[] }>("/api/admin/gramatica/morfemas")
      .then((r) => setLista(r.morfemas))
      .catch(() => setLista([]))
  return (
    <details className="mt-6 rounded-lg border p-3 text-sm" onToggle={(e) => (e.currentTarget.open && !lista ? void cargar() : undefined)}>
      <summary className="cursor-pointer font-medium">Sufijos y prefijos (corregir significado y ejemplos)</summary>
      <Input className="mt-2 h-8 max-w-xs" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Filtrar: wẽ, tiempo, caso…" />
      {!lista ? (
        <p className="mt-2 text-xs text-muted-foreground">Cargando…</p>
      ) : (
        <ul className="mt-2 divide-y">
          {lista
            .filter((m) => !filtro.trim() || `${m.forma} ${m.formaCorta ?? ""} ${m.grupo} ${m.significado}`.toLowerCase().includes(filtro.toLowerCase()))
            .map((m) => (
              <FilaMorfema key={m.id} m={m} onGuardado={cargar} />
            ))}
        </ul>
      )}
    </details>
  )
}

function FilaMorfema({ m, onGuardado }: { m: MorfemaAdmin; onGuardado: () => void }) {
  const [forma, setForma] = useState(m.forma)
  const [significado, setSignificado] = useState(m.significado)
  const [ejemplo, setEjemplo] = useState(m.ejemplo ?? "")
  const [msg, setMsg] = useState("")
  const guardar = async (cambios: Record<string, unknown>) => {
    try {
      await pedir(`/api/admin/gramatica/morfemas/${m.id}`, { method: "PATCH", body: JSON.stringify(cambios) })
      setMsg("Guardado")
      onGuardado()
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  const cambiado = forma !== m.forma || significado !== m.significado || ejemplo !== (m.ejemplo ?? "")
  return (
    <li className="grid gap-1 py-2 sm:grid-cols-[7rem_1fr_1fr_auto] sm:items-center">
      <Input className="h-8 font-mono" lang="pbb" value={forma} onChange={(e) => setForma(e.target.value)} aria-label="Forma" />
      <Input className="h-8" value={significado} onChange={(e) => setSignificado(e.target.value)} aria-label="Significado" />
      <Input className="h-8" lang="pbb" value={ejemplo} onChange={(e) => setEjemplo(e.target.value)} placeholder="Ejemplo" aria-label="Ejemplo" />
      <span className="flex items-center gap-1">
        <span className="text-2xs text-muted-foreground">
          {m.grupo}
          {m.territorioId ? " · Kwẽe Zi'j" : ""}
          {m.estado === "RETIRADO" ? " · archivado" : ""}
        </span>
        {cambiado && (
          <Button size="sm" className="h-7 px-2 text-xs" onClick={() => void guardar({ forma, significado, ejemplo })}>
            Guardar
          </Button>
        )}
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => void guardar({ estado: m.estado === "RETIRADO" ? "SEGUN_FUENTE" : "RETIRADO" })}>
          {m.estado === "RETIRADO" ? "Recuperar" : "Archivar"}
        </Button>
        {msg && <span className="text-2xs text-muted-foreground">{msg}</span>}
      </span>
    </li>
  )
}
