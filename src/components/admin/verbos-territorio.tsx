"use client"

/**
 * Panel de verbos: cómo se conjuga cada uno (con vista previa al escribir),
 * importar una hoja revisando antes de guardar y las terminaciones de cada
 * territorio. La vista previa usa el mismo conjugador que la ficha pública.
 */
import { useMemo, useState } from "react"
import { AlertTriangle, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"
import { conjugarVerbo, temaDe, PERSONAS_VERBO, TIEMPOS_VERBO, type DatosVerbo, type TiempoVerbo } from "@/lib/gramatica/conjugador"
import { INFO_PIEZA } from "@/lib/gramatica/piezas-verbo"
import { PERFIL_KWEE_ZIJ, type PerfilResuelto, type PerfilVerbal, type Seis } from "@/lib/gramatica/perfiles"
import type { FilaParaGuardar, FilaRevisada, ReporteVerbos } from "@/lib/gramatica/verbos-territorio"

const sel = "mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
const TERRITORIOS = [
  ["wila", "Kwẽe Zi'j"],
  ["toribio", "Vxuu Beh (Toribío)"],
  ["tierradentro", "Tierradentro"],
  ["caldono", "Caldono"],
] as const
const nombreDe = (id: string | null) => TERRITORIOS.find(([k]) => k === id)?.[1] ?? id ?? "sin territorio"

/** Todas las formas de un verbo, un tiempo por fila. */
export function ConjugacionPrevia({ raiz, datos, perfil = PERFIL_KWEE_ZIJ }: { raiz: string; datos: DatosVerbo; perfil?: PerfilVerbal }) {
  const r = useMemo(() => conjugarVerbo(raiz, datos, perfil), [raiz, datos, perfil])
  return (
    <div className="mt-2">
      {r.avisos.map((a) => (
        <p key={a} className="flex items-start gap-1 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-px h-3 w-3 shrink-0" aria-hidden /> {a}
        </p>
      ))}
      <div className="mt-1 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-medium">Tiempo</th>
              {PERSONAS_VERBO.map(([k, n]) => (
                <th key={k} className="py-1 pr-2 font-medium">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(TIEMPOS_VERBO) as TiempoVerbo[]).map((t) => {
              const formas = r.formas.filter((f) => f.tiempo === t)
              if (!formas.length) return null
              const suelta = formas.find((f) => f.persona === null)
              return (
                <tr key={t} className="border-t align-top">
                  <th scope="row" className="py-1 pr-2 font-normal text-muted-foreground">
                    {TIEMPOS_VERBO[t]}
                  </th>
                  {suelta ? (
                    <td colSpan={6} lang="pbb" className="py-1 font-semibold">
                      {suelta.formas.join(" / ")}
                    </td>
                  ) : (
                    PERSONAS_VERBO.map(([k]) => {
                      const f = formas.find((x) => x.persona === k)
                      return (
                        <td key={k} lang="pbb" className="py-1 pr-2 font-semibold" title={f?.excepcion ? "Dicha por el equipo: no sale de la regla" : undefined}>
                          {f?.formas.join(" / ")}
                          {f?.excepcion ? "*" : ""}
                        </td>
                      )
                    })
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const aTexto = (e?: Record<string, string>) => Object.entries(e ?? {}).map(([k, v]) => `${k} = ${v}`).join("\n")
const aExcepciones = (t: string) =>
  Object.fromEntries(
    t
      .split("\n")
      .map((l) => l.split("="))
      .filter((p) => p.length > 1 && p[0]!.trim())
      .map(([k, ...v]) => [k!.trim(), v.join("=").trim()])
  )

/** Campos de un verbo: clase, vocal propia, raíz si es otra, raíz con vocal y excepciones. */
function CamposVerbo({ datos, onCambio }: { datos: DatosVerbo; onCambio: (d: DatosVerbo) => void }) {
  const [ex, setEx] = useState(aTexto(datos.excepciones))
  const pon = (c: Partial<DatosVerbo>) => onCambio({ ...datos, ...c })
  return (
    <div className="grid gap-2 sm:grid-cols-5">
      <label className="text-xs">
        Clase
        <select className={sel} value={datos.clase} onChange={(e) => pon({ clase: e.target.value as DatosVerbo["clase"] })}>
          <option value="ACCION">De acción</option>
          <option value="DESCRIPTIVO">Descriptivo (ser, estar, tener…)</option>
        </select>
      </label>
      <label className="text-xs">
        Vocal propia
        <Input className="mt-1 h-9" lang="pbb" value={datos.vocal ?? ""} onChange={(e) => pon({ vocal: e.target.value.trim() || null })} placeholder="a, e, i, u, wẽ, we" />
      </label>
      <label className="text-xs">
        Raíz, si la ficha muestra otra
        <Input className="mt-1 h-9" lang="pbb" value={datos.raiz ?? ""} onChange={(e) => pon({ raiz: e.target.value || null })} placeholder="Piiy" />
      </label>
      <label className="text-xs">
        Otra raíz que también se usa
        <Input className="mt-1 h-9" lang="pbb" value={datos.otraRaiz ?? ""} onChange={(e) => pon({ otraRaiz: e.target.value || null })} placeholder="Fxi'j" />
      </label>
      {datos.otraRaiz && (
        <label className="text-xs">
          Vocal de la otra raíz, si es distinta
          <Input className="mt-1 h-9" lang="pbb" value={datos.otraVocal ?? ""} onChange={(e) => pon({ otraVocal: e.target.value.trim() || null })} placeholder={datos.vocal ?? "e"} />
        </label>
      )}
      <label className="text-xs">
        Raíz con su vocal, si cambia
        <Input className="mt-1 h-9" lang="pbb" value={datos.tema ?? ""} onChange={(e) => pon({ tema: e.target.value || null })} placeholder="yuwe" />
      </label>
      <details className="text-xs sm:col-span-5">
        <summary className="cursor-pointer">Formas que no siguen la regla</summary>
        <p className="mt-1 text-muted-foreground">
          Una por línea: <code>presente.3s = Jiia&apos;</code>. Vacía (<code>proceso =</code>) = no se publica. Tiempos: {Object.keys(TIEMPOS_VERBO).join(", ")}.
        </p>
        <textarea
          className="mt-1 h-20 w-full rounded-md border bg-background p-2 font-mono"
          value={ex}
          onChange={(e) => {
            setEx(e.target.value)
            const x = aExcepciones(e.target.value)
            pon({ excepciones: Object.keys(x).length ? x : undefined })
          }}
        />
      </details>
    </div>
  )
}

/** Cómo se conjuga la escritura de un territorio: se ve mientras se escribe. */
export function EditarVerbo({ fichaId, espanol, territorioId, forma, guardado, vocalFicha, claseFicha, onGuardado }: { fichaId: string; espanol: string; territorioId: string; forma: string; guardado: DatosVerbo | null; vocalFicha: string | null; claseFicha: string | null; onGuardado: () => void }) {
  const [datos, setDatos] = useState<DatosVerbo>(guardado ?? { clase: claseFicha === "DESCRIPTIVO" ? "DESCRIPTIVO" : "ACCION", vocal: territorioId === "wila" ? vocalFicha : null })
  const [perfil, setPerfil] = useState<PerfilResuelto | null>(null)
  const [msg, setMsg] = useState("")
  const raiz = datos.raiz || forma.split(",")[0]!.trim()
  const abrir = () => {
    if (!perfil) pedir<{ perfil: PerfilResuelto | null }>(`/api/admin/gramatica/perfiles/${territorioId}`).then((r) => setPerfil(r.perfil)).catch((e: Error) => setMsg(e.message))
  }
  const guardar = async () => {
    try {
      const fila: FilaParaGuardar = { espanol, raiz: forma.split(",")[0]!.trim(), datos, fichaId }
      const r = await pedir<ReporteVerbos>("/api/admin/gramatica/verbos", { method: "POST", body: JSON.stringify({ accion: "guardar", territorio: territorioId, filas: [fila] }) })
      setMsg(r.saltados[0]?.motivo ?? "Guardado")
      if (!r.saltados.length) onGuardado()
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  return (
    <details className="mt-2 rounded-md border p-2 text-sm" onToggle={(e) => e.currentTarget.open && abrir()}>
      <summary className="cursor-pointer font-medium">Conjugación {guardado?.vocal ? `(vocal propia: ${guardado.vocal})` : ""}</summary>
      <div className="mt-2">
        <CamposVerbo datos={datos} onCambio={setDatos} />
        {perfil ? (
          <>
            {perfil.estado === "PLANTILLA" && <p className="mt-2 text-xs text-muted-foreground">Las terminaciones de {nombreDe(territorioId)} están en plantilla: esto solo se ve aquí.</p>}
            <ConjugacionPrevia raiz={raiz} datos={datos} perfil={perfil.perfil} />
          </>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">{msg || "Este territorio aún no tiene terminaciones."}</p>
        )}
        <div className="mt-2 flex items-center gap-2">
          <Button size="sm" onClick={() => void guardar()} disabled={!perfil}>
            Guardar conjugación
          </Button>
          {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
        </div>
      </div>
    </details>
  )
}

const SITUACION: Record<FilaRevisada["situacion"], string> = {
  lista: "Listos",
  "falta-territorio": "La ficha no tiene forma de este territorio",
  "otra-forma": "La ficha tiene otra escritura",
  varias: "Varias fichas posibles",
  "sin-ficha": "Sin ficha",
}
const ORDEN = Object.keys(SITUACION) as FilaRevisada["situacion"][]

/** Importar verbos: hoja o lista preparada → revisar → guardar solo lo escogido. */
export function ImportarVerbos() {
  const [territorio, setTerritorio] = useState("wila")
  const [texto, setTexto] = useState("")
  const [filas, setFilas] = useState<FilaRevisada[] | null>(null)
  const [perfil, setPerfil] = useState<PerfilResuelto | null>(null)
  const [elegidas, setElegidas] = useState<Set<number>>(new Set())
  const [fichaDe, setFichaDe] = useState<Record<number, string>>({})
  const [ver, setVer] = useState<number | null>(null)
  const [msg, setMsg] = useState("")
  const [rep, setRep] = useState<ReporteVerbos | null>(null)
  const [ocupado, setOcupado] = useState(false)

  const revisar = async (preparados: boolean) => {
    setOcupado(true)
    setMsg("")
    setRep(null)
    try {
      const r = await pedir<{ filas: FilaRevisada[]; perfil: PerfilResuelto }>("/api/admin/gramatica/verbos", {
        method: "POST",
        body: JSON.stringify({ accion: "revisar", territorio, ...(preparados ? { preparados: true } : { texto }) }),
      })
      setFilas(r.filas)
      setPerfil(r.perfil)
      setFichaDe({})
      setVer(null)
      // Solo quedan marcados los que no cambian ninguna escritura.
      setElegidas(new Set(r.filas.flatMap((f, i) => (f.situacion === "lista" && !f.igualQueAntes ? [i] : []))))
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }
  const guardar = async () => {
    if (!filas) return
    setOcupado(true)
    try {
      const envio: FilaParaGuardar[] = [...elegidas].map((i) => {
        const f = filas[i]!
        const unica = f.candidatas.length === 1 ? f.candidatas[0]!.fichaId : null
        return { espanol: f.espanol, raiz: f.raiz, datos: f.datos, fichaId: fichaDe[i] ?? unica, agregarForma: f.situacion !== "lista", crearFicha: f.situacion === "sin-ficha" }
      })
      const r = await pedir<ReporteVerbos>("/api/admin/gramatica/verbos", { method: "POST", body: JSON.stringify({ accion: "guardar", territorio, filas: envio }) })
      setRep(r)
      setFilas(null)
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }
  const marcar = (i: number, si: boolean) =>
    setElegidas((s) => {
      const n = new Set(s)
      if (si) n.add(i)
      else n.delete(i)
      return n
    })
  const puede = (f: FilaRevisada, i: number) => f.situacion !== "varias" || Boolean(fichaDe[i])

  return (
    <details className="mt-6 rounded-lg border p-3 text-sm">
      <summary className="cursor-pointer font-medium">Importar verbos y revisar sus formas</summary>
      <p className="mt-2 text-xs text-muted-foreground">
        Pega la hoja (desde Excel o CSV) con las columnas <code>español</code>, <code>raíz</code>, <code>vocal</code>, <code>clase</code> (acción o descriptivo) y, si hace falta, <code>tema</code>. Primero se revisa; nada se guarda
        hasta que lo escojas.
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-[14rem_1fr]">
        <label className="text-xs">
          Territorio
          <select className={sel} value={territorio} onChange={(e) => setTerritorio(e.target.value)}>
            {TERRITORIOS.filter(([k]) => k !== "caldono").map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <textarea className="h-24 w-full rounded-md border bg-background p-2 font-mono text-xs" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Hoja de verbos" placeholder={"español,raíz,vocal,clase\nAprender,Piiy,a,acción"} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => void revisar(false)} disabled={ocupado || !texto.trim()}>
          Revisar
        </Button>
        {territorio === "wila" && (
          <Button size="sm" variant="outline" onClick={() => void revisar(true)} disabled={ocupado}>
            Revisar los verbos preparados de Kwẽe Zi&apos;j
          </Button>
        )}
        {ocupado && <span className="text-xs text-muted-foreground">Un momento…</span>}
        {msg && <span className="text-xs text-destructive">{msg}</span>}
      </div>

      {rep && (
        <div className="mt-3 rounded-md bg-muted p-2 text-xs">
          <p>
            <Check className="mr-1 inline h-3 w-3" aria-hidden />
            {rep.guardados} verbos guardados{rep.formasAgregadas.length ? `, ${rep.formasAgregadas.length} escrituras agregadas` : ""}
            {rep.fichasCreadas.length ? `, ${rep.fichasCreadas.length} fichas nuevas` : ""}.
          </p>
          {rep.saltados.map((s) => (
            <p key={s.raiz} className="text-destructive">
              {s.raiz}: {s.motivo}
            </p>
          ))}
        </div>
      )}

      {filas && perfil && (
        <div className="mt-3">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b bg-background py-2">
            <Button size="sm" onClick={() => void guardar()} disabled={ocupado || elegidas.size === 0}>
              Guardar {elegidas.size} escogidos
            </Button>
            <span className="text-xs text-muted-foreground">{ORDEN.map((s) => [s, filas.filter((f) => f.situacion === s).length] as const).filter(([, n]) => n).map(([s, n]) => `${SITUACION[s]}: ${n}`).join(" · ")}</span>
          </div>
          {ORDEN.map((s) => {
            const grupo = filas.map((f, i) => ({ f, i })).filter((x) => x.f.situacion === s)
            if (!grupo.length) return null
            return (
              <section key={s} className="mt-3">
                <h3 className="text-sm font-semibold">{SITUACION[s]}</h3>
                <ul className="divide-y">
                  {grupo.map(({ f, i }) => (
                    <li key={i} className="py-1.5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <input type="checkbox" checked={elegidas.has(i)} disabled={!puede(f, i)} onChange={(e) => marcar(i, e.target.checked)} aria-label={`Guardar ${f.raiz}`} />
                        <b lang="pbb">{f.raiz}</b>
                        <span>{f.espanol}</span>
                        <span className="text-xs text-muted-foreground">
                          {f.datos.tema ? `con vocal: ${f.datos.tema}` : f.datos.vocal ? `vocal: ${f.datos.vocal}` : temaDe(f.raiz) ? "" : "falta la vocal propia"}
                          {f.anterior?.vocal && f.anterior.vocal !== f.datos.vocal ? ` (antes: ${f.anterior.vocal})` : ""}
                          {f.igualQueAntes ? " · ya está igual" : ""}
                        </span>
                        {f.nota && <span className="text-xs text-amber-800 dark:text-amber-300">{f.nota}</span>}
                        <Button size="sm" variant="ghost" className="ml-auto h-7 px-2 text-xs" onClick={() => setVer((v) => (v === i ? null : i))} aria-expanded={ver === i}>
                          {ver === i ? "Ocultar formas" : "Ver formas"}
                        </Button>
                      </div>
                      {s === "varias" ? (
                        <select
                          className="ml-7 mt-1 h-8 rounded-md border bg-background px-2 text-xs"
                          aria-label={`Ficha de ${f.raiz}`}
                          value={fichaDe[i] ?? ""}
                          onChange={(e) => {
                            setFichaDe((x) => ({ ...x, [i]: e.target.value }))
                            marcar(i, Boolean(e.target.value))
                          }}
                        >
                          <option value="">¿Cuál ficha es?</option>
                          {f.candidatas.map((c) => (
                            <option key={c.fichaId} value={c.fichaId}>
                              {c.codigo} · {c.espanol} · {c.formas.map((x) => x.forma).join(", ")}
                            </option>
                          ))}
                        </select>
                      ) : s === "sin-ficha" ? (
                        <p className="ml-7 text-xs text-muted-foreground">Al guardar se crea la ficha.</p>
                      ) : s !== "lista" ? (
                        <p className="ml-7 text-xs text-muted-foreground">
                          {f.candidatas[0]?.codigo} {f.candidatas[0]?.espanol}: {f.candidatas[0]?.formas.map((x) => `${x.forma} (${nombreDe(x.territorioId)})`).join(", ")}. Al guardar se agrega <b lang="pbb">{f.raiz}</b>; las demás se conservan.
                        </p>
                      ) : null}
                      {ver === i && <ConjugacionPrevia raiz={f.raiz} datos={f.datos} perfil={perfil.perfil} />}
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
    </details>
  )
}

const CAMPOS_SEIS: [keyof PerfilVerbal & ("personas" | "pasado" | "negacion" | "quiere" | "futuro" | "pregunta" | "preguntaEstado"), string][] = [
  ["personas", "Persona"],
  ["pasado", "Ayer o antes"],
  ["negacion", "No"],
  ["quiere", "Quiere"],
  ["futuro", "Futuro"],
  ["pregunta", "Pregunta"],
  ["preguntaEstado", "Pregunta (querer, ser, estar)"],
]
const CAMPOS_UNO: [keyof PerfilVerbal & ("saltillo" | "seEsta" | "seEstaEl" | "seEstaEllos" | "reciente" | "negacionDescriptivoEl" | "vaAYo" | "invitacion" | "prohibitivo" | "agente" | "aVerbo" | "gerundio" | "orden" | "ordenPlural"), string][] = [
  ["saltillo", "Lo hace ahora"],
  ["seEsta", "Se está …-ando"],
  ["seEstaEl", "Se está: él"],
  ["seEstaEllos", "Se está: ellos"],
  ["reciente", "Desde anoche"],
  ["negacionDescriptivoEl", "No: él (descriptivos)"],
  ["vaAYo", "Va a: yo"],
  ["invitacion", "Invitación"],
  ["prohibitivo", "No lo hagas"],
  ["agente", "El que lo hace"],
  ["aVerbo", "A… (a hacerlo)"],
  ["gerundio", "…-ando"],
  ["orden", "Orden (antes)"],
  ["ordenPlural", "Orden: ustedes"],
]
type PiezaPanel = { texto: string; clave: string; persona: string | null; nombre: string; morfemaId: string | null; fichaId: string | null; audio: boolean }

/** Terminaciones de un territorio, con ejemplo en vivo, y qué piezas ya tienen explicación, ficha y audio. */
export function TerminacionesTerritorio() {
  const [territorio, setTerritorio] = useState("wila")
  const [datos, setDatos] = useState<{ perfil: PerfilResuelto | null; piezas: PiezaPanel[] } | null>(null)
  const [p, setP] = useState<PerfilVerbal>(PERFIL_KWEE_ZIJ)
  const [estado, setEstado] = useState<"EN_USO" | "PLANTILLA">("PLANTILLA")
  const [ejemplo, setEjemplo] = useState({ raiz: "Piiy", vocal: "a" })
  const [msg, setMsg] = useState("")
  const [base, setBase] = useState<PerfilVerbal>(PERFIL_KWEE_ZIJ)

  const poner = (r: { perfil: PerfilResuelto | null; piezas: PiezaPanel[] }) => {
    setDatos(r)
    setP(r.perfil?.perfil ?? PERFIL_KWEE_ZIJ)
    setEstado(r.perfil?.estado ?? "PLANTILLA")
  }
  const cargar = async (t: string) => {
    setTerritorio(t)
    setMsg("")
    try {
      if (t !== "wila") setBase((await pedir<{ perfil: PerfilResuelto }>("/api/admin/gramatica/perfiles/wila")).perfil.perfil)
      else setBase(PERFIL_KWEE_ZIJ)
      poner(await pedir(`/api/admin/gramatica/perfiles/${t}`))
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  /** Solo lo que es distinto de lo heredado se guarda como propio; lo demás sigue heredando. */
  const propios = Object.fromEntries(Object.entries(p).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k as keyof PerfilVerbal])))
  const guardar = async () => {
    try {
      poner(await pedir(`/api/admin/gramatica/perfiles/${territorio}`, { method: "PUT", body: JSON.stringify({ estado, heredaDe: territorio === "wila" ? null : "wila", cambios: propios }) }))
      setMsg("Guardado")
    } catch (e) {
      setMsg((e as Error).message)
    }
  }
  const marca = (k: string) => (k in propios ? "border-primary" : "")
  const datosEjemplo = useMemo<DatosVerbo>(() => ({ clase: "ACCION", vocal: ejemplo.vocal || null }), [ejemplo.vocal])
  return (
    <details className="mt-6 rounded-lg border p-3 text-sm" onToggle={(e) => e.currentTarget.open && !datos && void cargar(territorio)}>
      <summary className="cursor-pointer font-medium">Terminaciones de los verbos por territorio</summary>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <label className="text-xs">
          Territorio
          <select className={sel} value={territorio} onChange={(e) => void cargar(e.target.value)}>
            {TERRITORIOS.map(([k, n]) => (
              <option key={k} value={k}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs">
          Estado
          <select className={sel} value={estado} onChange={(e) => setEstado(e.target.value as typeof estado)}>
            <option value="PLANTILLA">Plantilla: solo se ve aquí</option>
            <option value="EN_USO">En uso: se publica</option>
          </select>
        </label>
        {territorio !== "wila" && <p className="max-w-md text-xs text-muted-foreground">Parte de Kwẽe Zi&apos;j. Lo que cambies queda con borde verde y es lo único propio; no la pongas en uso hasta que lo confirmen allá.</p>}
      </div>
      {datos && (
        <>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-xs">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="font-medium" />
                  {PERSONAS_VERBO.map(([k, n]) => (
                    <th key={k} className="px-1 font-medium">
                      {n}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CAMPOS_SEIS.map(([k, n]) => (
                  <tr key={k}>
                    <th scope="row" className="pr-2 text-left font-normal">
                      {n}
                    </th>
                    {p[k].map((t, i) => (
                      <td key={i} className="p-0.5">
                        <Input className={`h-8 ${marca(k)}`} lang="pbb" aria-label={`${n}: ${PERSONAS_VERBO[i]![1]}`} value={t} onChange={(e) => setP({ ...p, [k]: p[k].map((x, j) => (j === i ? e.target.value : x)) as Seis })} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {CAMPOS_UNO.map(([k, n]) => (
              <label key={k} className="text-xs">
                {n}
                <Input className={`mt-0.5 h-8 ${marca(k)}`} lang="pbb" value={p[k]} onChange={(e) => setP({ ...p, [k]: e.target.value })} />
              </label>
            ))}
            <label className="text-xs">
              Tú, otra manera
              <Input className={`mt-0.5 h-8 ${marca("opcion2")}`} lang="pbb" value={p.opcion2.tu} onChange={(e) => setP({ ...p, opcion2: { ...p.opcion2, tu: e.target.value } })} />
            </label>
            <label className="text-xs">
              Ustedes, otra manera
              <Input className={`mt-0.5 h-8 ${marca("opcion2")}`} lang="pbb" value={p.opcion2.ustedes} onChange={(e) => setP({ ...p, opcion2: { ...p.opcion2, ustedes: e.target.value } })} />
            </label>
            <label className="text-xs">
              Él (descriptivos)
              <Input className={`mt-0.5 h-8 ${marca("descriptivo")}`} lang="pbb" value={p.descriptivo.el} onChange={(e) => setP({ ...p, descriptivo: { ...p.descriptivo, el: e.target.value } })} />
            </label>
            <label className="text-xs">
              Ellos (descriptivos)
              <Input className={`mt-0.5 h-8 ${marca("descriptivo")}`} lang="pbb" value={p.descriptivo.ellos} onChange={(e) => setP({ ...p, descriptivo: { ...p.descriptivo, ellos: e.target.value } })} />
            </label>
            <label className="flex items-center gap-1 self-end pb-2 text-xs">
              <input type="checkbox" checked={p.ordenFusion} onChange={(e) => setP({ ...p, ordenFusion: e.target.checked })} /> La m- se junta (p → b)
            </label>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Button size="sm" onClick={() => void guardar()}>
              Guardar terminaciones
            </Button>
            {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
          </div>

          <h3 className="mt-4 font-semibold">Ejemplo</h3>
          <div className="mt-1 flex gap-2">
            <Input className="h-8 w-32" lang="pbb" aria-label="Raíz de ejemplo" value={ejemplo.raiz} onChange={(e) => setEjemplo({ ...ejemplo, raiz: e.target.value })} />
            <Input className="h-8 w-20" lang="pbb" aria-label="Vocal de ejemplo" value={ejemplo.vocal} onChange={(e) => setEjemplo({ ...ejemplo, vocal: e.target.value.trim() })} />
          </div>
          <ConjugacionPrevia raiz={ejemplo.raiz} datos={datosEjemplo} perfil={p} />

          <h3 className="mt-4 font-semibold">Cada pieza con su explicación</h3>
          <p className="text-xs text-muted-foreground">
            {datos.piezas.filter((x) => x.morfemaId).length} de {datos.piezas.length} explicadas · {datos.piezas.filter((x) => x.fichaId).length} con ficha · {datos.piezas.filter((x) => x.audio).length} con audio
          </p>
          <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {datos.piezas.map((x) => (
              <PiezaFila key={`${x.clave}${x.persona}${x.texto}`} x={x} territorio={territorio} onCambio={() => void cargar(territorio)} />
            ))}
          </ul>
        </>
      )}
      {!datos && msg && <p className="mt-2 text-xs text-destructive">{msg}</p>}
    </details>
  )
}

/** Una pieza: qué le falta (explicación, ficha, audio) y cómo enlazarla a su ficha. */
function PiezaFila({ x, territorio, onCambio }: { x: PiezaPanel; territorio: string; onCambio: () => void }) {
  const [q, setQ] = useState("")
  const [res, setRes] = useState<{ id: string; spanish: string; nasaYuwe: string }[] | null>(null)
  const [msg, setMsg] = useState("")
  const buscar = () =>
    pedir<{ fichas: { id: string; spanish: string; nasaYuwe: string }[] }>(`/api/admin/carga/buscar?q=${encodeURIComponent(q)}&territorio=wila`)
      .then((r) => setRes(r.fichas))
      .catch((e: Error) => setMsg(e.message))
  const enlazar = (fichaId: string) =>
    pedir(`/api/admin/gramatica/morfemas/${x.morfemaId}`, { method: "PATCH", body: JSON.stringify({ fichaId }) })
      .then(onCambio)
      .catch((e: Error) => setMsg(e.message))
  const agregar = () => {
    const info = x.clave === "persona" ? { grupo: "persona", rasgo: (x.persona ?? "").toUpperCase() } : { grupo: INFO_PIEZA[x.clave as keyof typeof INFO_PIEZA].grupo, rasgo: INFO_PIEZA[x.clave as keyof typeof INFO_PIEZA].rasgos[0] }
    return pedir("/api/admin/gramatica/morfemas", { method: "POST", body: JSON.stringify({ ...info, forma: x.texto, tipo: x.clave === "orden" ? "prefijo" : "sufijo", significado: x.nombre, territorioId: territorio }) })
      .then(onCambio)
      .catch((e: Error) => setMsg(e.message))
  }
  return (
    <li className="flex flex-wrap items-center gap-2 border-t py-1.5 text-xs">
      <b lang="pbb" className="font-mono text-sm">
        {x.texto}
      </b>
      <span>{x.nombre}</span>
      <span className="ml-auto text-muted-foreground">{!x.morfemaId ? "sin explicación" : !x.fichaId ? "sin ficha" : x.audio ? "ficha y audio" : "falta grabar"}</span>
      {!x.morfemaId && (
        <button type="button" className="text-primary underline" onClick={() => void agregar()}>
          Agregar a «Sufijos y prefijos»
        </button>
      )}
      {x.morfemaId && !x.fichaId && (
        <details className="basis-full">
          <summary className="cursor-pointer text-primary">Enlazar con su ficha</summary>
          <form
            className="mt-1 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void buscar()
            }}
          >
            <Input className="h-8" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Español de la ficha" aria-label={`Buscar la ficha de ${x.texto}`} />
            <Button size="sm" variant="outline" className="h-8" type="submit" disabled={!q.trim()}>
              Buscar
            </Button>
          </form>
          {res?.length === 0 && <p className="mt-1 text-muted-foreground">No hay ficha: créala en «Palabras» con la categoría «sufijo» y vuelve.</p>}
          {res?.map((f) => (
            <button key={f.id} type="button" className="mr-3 mt-1 underline" onClick={() => void enlazar(f.id)}>
              {f.nasaYuwe} — {f.spanish}
            </button>
          ))}
        </details>
      )}
      {msg && <span className="basis-full text-destructive">{msg}</span>}
    </li>
  )
}
