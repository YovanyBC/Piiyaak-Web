/**
 * Guardar las terminaciones de un territorio e importar verbos con vista
 * previa. Todo queda en la ficha: al agregar un verbo con su vocal propia, sus
 * formas salen solas.
 */
import type { Prisma, PrismaClient } from "@prisma/client"
import { bumpContentVersion } from "@/lib/content-version"
import { agregarEscritura, preferirKweeZij } from "@/lib/fichas/editar-escrituras"
import { sincronizarPalabra } from "@/lib/fichas/sincronizar"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import type { DatosVerbo } from "./conjugador"
import { leerCambios } from "./perfiles"
import { corto, ErrorVerbo, leerDatosVerbo, perfilDe, verboDeRasgos } from "./verbos-datos"

const igual = (a: string, b: string) => normalizaForma(a).toLocaleLowerCase("es") === normalizaForma(b).toLocaleLowerCase("es")

/* ── Terminaciones por territorio ── */

/** Guarda solo lo propio del territorio. «En uso» = sus conjugaciones se publican. */
export async function guardarPerfil(db: PrismaClient, territorioId: string, x: unknown, usuario: string) {
  const e = (x ?? {}) as { estado?: unknown; heredaDe?: unknown; cambios?: unknown }
  if (!(await db.territorio.findUnique({ where: { id: territorioId }, select: { id: true } }))) throw new ErrorVerbo("El territorio no existe.", 404)
  const estado = e.estado === "EN_USO" ? "EN_USO" : "PLANTILLA"
  const heredaDe = typeof e.heredaDe === "string" && e.heredaDe && e.heredaDe !== territorioId ? e.heredaDe : null
  let cambios: ReturnType<typeof leerCambios>
  try {
    cambios = leerCambios(e.cambios ?? {})
  } catch (err) {
    throw new ErrorVerbo((err as Error).message)
  }
  const data = { estado, heredaDe, cambios: cambios as Prisma.InputJsonValue, editadoPor: usuario } as const
  await db.perfilVerbal.upsert({ where: { territorioId }, create: { territorioId, ...data }, update: data })
  return perfilDe(db, territorioId)
}

/* ── Importar con vista previa ── */

export type FilaVerbo = { espanol: string; raiz: string; datos: DatosVerbo; nota?: string | null }
export type SituacionVerbo =
  | "lista" // la ficha tiene esa raíz en este territorio
  | "falta-territorio" // la ficha existe, pero no tiene forma de este territorio
  | "otra-forma" // este territorio ya tiene otra escritura en la ficha
  | "varias" // hay varias fichas posibles: escoge una persona
  | "sin-ficha"
export type Candidata = { fichaId: string; codigo: string; espanol: string; formas: { id: string; territorioId: string | null; forma: string }[] }
export type FilaRevisada = FilaVerbo & { situacion: SituacionVerbo; candidatas: Candidata[]; anterior: { vocal: string | null; clase: string | null } | null; igualQueAntes: boolean }

/** Hoja (CSV o copiada de Excel) o JSON → filas. Columnas: espanol, raiz, vocal, clase, tema. */
export function leerHojaVerbos(texto: string): FilaVerbo[] {
  const t = texto.replace(/^\uFEFF/, "").trim()
  if (!t) throw new ErrorVerbo("La hoja está vacía.")
  if (t.startsWith("[")) {
    let lista: unknown
    try {
      lista = JSON.parse(t)
    } catch {
      throw new ErrorVerbo("El texto no se puede leer como JSON.")
    }
    return (lista as Record<string, unknown>[]).map((f, i) => fila(f.espanol, f.raiz, f.datos ?? f, f.nota, i + 1))
  }
  const lineas = t.replace(/\r/g, "").split("\n").filter((l) => l.trim())
  const sep = ["\t", ";", ","].find((s) => lineas[0]!.includes(s)) ?? ","
  const partir = (l: string) => {
    const out: string[] = []
    let actual = ""
    let comillas = false
    for (const c of l) {
      if (c === '"') comillas = !comillas
      else if (c === sep && !comillas) {
        out.push(actual.trim())
        actual = ""
      } else actual += c
    }
    return [...out, actual.trim()]
  }
  const cab = partir(lineas[0]!).map((c) => claveBusqueda(c).replace(/\s.*/, ""))
  for (const c of ["espanol", "raiz"]) if (!cab.includes(c)) throw new ErrorVerbo("La hoja necesita las columnas «español» y «raíz».")
  return lineas.slice(1).map((l, i) => {
    const f = Object.fromEntries(partir(l).map((v, k) => [cab[k], v])) as Record<string, string>
    const clase = claveBusqueda(f.clase ?? "").startsWith("desc") ? "DESCRIPTIVO" : "ACCION"
    return fila(f.espanol, f.raiz, { clase, vocal: f.vocal, tema: f.tema }, f.nota, i + 2)
  })
}

function fila(espanol: unknown, raiz: unknown, datos: unknown, nota: unknown, n: number): FilaVerbo {
  const es = typeof espanol === "string" ? espanol.trim().slice(0, 190) : ""
  const r = corto(raiz, 60)
  if (!es || !r) throw new ErrorVerbo(`Fila ${n}: faltan el español o la raíz.`)
  try {
    const d = leerDatosVerbo(datos)
    if (!d) throw new ErrorVerbo("la clase va como acción o descriptivo")
    return { espanol: es, raiz: r, datos: d, nota: typeof nota === "string" ? nota.slice(0, 300) : null }
  } catch (e) {
    throw new ErrorVerbo(`Fila ${n} (${r}): ${(e as Error).message}`)
  }
}

const primera = (s: string) => claveBusqueda(s.split(/[,;(]/)[0]!)
const sinOrden = (o: unknown): string => JSON.stringify(o, (_k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v))

/** Busca la ficha de cada verbo y dice qué pasaría al guardar. No cambia nada. */
export async function revisarVerbos(db: PrismaClient, territorioId: string, filas: FilaVerbo[]): Promise<FilaRevisada[]> {
  const fichas = await db.ficha.findMany({
    where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
    select: {
      id: true,
      codigo: true,
      claseVerbo: true,
      vocalImperfectivo: true,
      categoriaId: true,
      glosas: { where: { eliminadoEn: null, estado: { not: "RETIRADO" } }, select: { texto: true, principal: true } },
      escrituras: { where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } }, select: { id: true, forma: true, territorioId: true, rasgos: true } },
    },
  })
  return filas.map((f) => {
    const es = claveBusqueda(f.espanol)
    const dice = (x: (typeof fichas)[number], exacto: boolean) =>
      x.glosas.some((g) => (exacto ? claveBusqueda(g.texto) === es : primera(g.texto) === primera(f.espanol)))
    const conRaiz = (x: (typeof fichas)[number], t: string | null) =>
      x.escrituras.some((e) => (t === null || e.territorioId === t) && e.forma.split(",").some((p) => igual(p, f.raiz)))
    const aqui = fichas.filter((x) => conRaiz(x, territorioId))
    const porEspanol = fichas.filter((x) => dice(x, true))
    const parecidas = porEspanol.length ? porEspanol : fichas.filter((x) => dice(x, false) && (x.categoriaId === "verbo" || x.claseVerbo))
    // La raíz manda; el español desempata los homónimos (Ũs: entregar / estar acostado).
    let sel = aqui.filter((x) => dice(x, true))
    if (!sel.length) sel = aqui.filter((x) => dice(x, false))
    if (!sel.length && !parecidas.length && aqui.length === 1 && aqui[0]!.categoriaId === "verbo") sel = aqui
    const conAqui = sel.length > 0
    if (!conAqui) sel = parecidas
    const unica = sel.length === 1 ? sel[0]! : null
    const delTerritorio = unica?.escrituras.filter((e) => e.territorioId === territorioId) ?? []
    const situacion: SituacionVerbo = !sel.length ? "sin-ficha" : !unica ? "varias" : conAqui ? "lista" : delTerritorio.length ? "otra-forma" : "falta-territorio"
    const esc = conAqui && unica ? unica.escrituras.find((e) => e.territorioId === territorioId && e.forma.split(",").some((p) => igual(p, f.raiz))) : null
    const ya = verboDeRasgos(esc?.rasgos)
    return {
      ...f,
      situacion,
      candidatas: sel.slice(0, 6).map((x) => ({
        fichaId: x.id,
        codigo: x.codigo,
        espanol: x.glosas.find((g) => g.principal)?.texto ?? x.glosas[0]?.texto ?? "",
        formas: x.escrituras.map((e) => ({ id: e.id, territorioId: e.territorioId, forma: e.forma })),
      })),
      anterior: unica ? { vocal: ya?.vocal ?? (territorioId === "wila" ? unica.vocalImperfectivo : null), clase: ya?.clase ?? unica.claseVerbo } : null,
      igualQueAntes: ya !== null && sinOrden(ya) === sinOrden(f.datos),
    }
  })
}

export type FilaParaGuardar = FilaVerbo & { fichaId?: string | null; /** Permiso para agregar la escritura que falta. */ agregarForma?: boolean; crearFicha?: boolean }
export type ReporteVerbos = { guardados: number; formasAgregadas: string[]; fichasCreadas: string[]; saltados: { raiz: string; motivo: string }[] }

/**
 * Guarda los verbos ya revisados. No borra ni reemplaza escrituras: si la ficha
 * tiene otra forma en el territorio, se agrega al lado solo con permiso.
 */
export async function guardarVerbos(db: PrismaClient, territorioId: string, filas: FilaParaGuardar[], usuario: { id: string; nombre: string }): Promise<ReporteVerbos> {
  const rep: ReporteVerbos = { guardados: 0, formasAgregadas: [], fichasCreadas: [], saltados: [] }
  for (const f of filas) {
    try {
      let fichaId: string = f.fichaId || ""
      if (!fichaId) {
        if (!f.crearFicha) throw new ErrorVerbo("no tiene ficha")
        if (territorioId !== "wila") throw new ErrorVerbo("las fichas nuevas se crean con la forma de Kwẽe Zi'j")
        const w = await db.$transaction(async (tx) => {
          const c = await tx.dictionaryWord.create({ data: { spanish: f.espanol, nasaYuwe: f.raiz, category: "verbo", status: "PUBLISHED" } })
          await tx.auditLog.create({ data: { action: "CREATE", entity: "DictionaryWord", entityId: c.id, changes: JSON.stringify({ spanish: f.espanol, nasaYuwe: f.raiz, responsable: usuario.nombre }), userId: usuario.id, wordId: c.id } })
          await bumpContentVersion(tx)
          return c
        })
        await sincronizarPalabra(db, w.id, true, usuario.nombre)
        fichaId = w.id
        rep.fichasCreadas.push(`${f.raiz} — ${f.espanol}`)
      }
      const buscar = () =>
        db.escritura.findMany({
          where: { fichaId, territorioId, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } },
          select: { id: true, forma: true, rasgos: true },
        })
      const de = (l: { id: string; forma: string; rasgos: unknown }[]) => l.find((e) => e.forma.split(",").some((p) => igual(p, f.raiz)))
      let esc = de(await buscar())
      if (!esc) {
        if (!f.agregarForma) throw new ErrorVerbo("la ficha no tiene esa forma en este territorio")
        const nueva = await agregarEscritura(db, fichaId, { forma: f.raiz, territorioId }, usuario.nombre)
        // Kwẽe Zi'j es la principal del diccionario; la de otro territorio se conserva.
        await preferirKweeZij(db, nueva.id, usuario.nombre, usuario.id)
        rep.formasAgregadas.push(`${f.raiz} — ${f.espanol}`)
        esc = de(await buscar())
      }
      if (!esc) throw new ErrorVerbo("no se encontró la escritura")
      const rasgos = { ...((esc.rasgos as Record<string, unknown> | null) ?? {}), verbo: f.datos }
      await db.$transaction([
        db.escritura.update({ where: { id: esc.id }, data: { rasgos: rasgos as unknown as Prisma.InputJsonValue } }),
        // La clase y la vocal también quedan en la ficha (Kwẽe Zi'j), que es de donde leen los ejemplos.
        db.ficha.update({
          where: { id: fichaId },
          data: {
            claseVerbo: f.datos.clase,
            ...(territorioId === "wila" ? { vocalImperfectivo: f.datos.vocal ?? null } : {}),
          },
        }),
        db.ficha.updateMany({ where: { id: fichaId, claseRaiz: null }, data: { claseRaiz: "V" } }),
      ])
      rep.guardados++
    } catch (e) {
      if (!(e instanceof Error)) throw e
      if (!(e instanceof ErrorVerbo)) console.error("[verbos] guardar", f.raiz, e)
      rep.saltados.push({ raiz: `${f.raiz} (${f.espanol})`, motivo: e instanceof ErrorVerbo ? e.message : "error al guardar" })
    }
  }
  return rep
}
