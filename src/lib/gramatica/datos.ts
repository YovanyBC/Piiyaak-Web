/**
 * Datos de gramática: clase de las raíces (en la ficha), formas registradas
 * (FormaGramatical, por escritura) y sufijos y prefijos (Morfema).
 */
import type { PrismaClient } from "@prisma/client"
import { significadoDe } from "@/lib/fichas/territorio-formas"
import { claveBusqueda, normalizaForma } from "@/lib/nasa-yuwe/normaliza"
import { coincideConMotor, describirRasgos, propuestaMotor, type Rasgos } from "./rasgos"
import { conjugar, raizDe, type Conjugacion, type GrupoConjugacion } from "./conjugaciones"
import type { DatosVerbo, Pieza } from "./conjugador"
import type { PerfilVerbal } from "./perfiles"
import { formasDeNombre, partirLugar } from "./nombres"
import { clavePieza, morfemaDe, nombrePieza, piezasDelPerfil, type MorfemaBreve } from "./piezas-verbo"
import { perfilDe, verboDeRasgos } from "./verbos-datos"
import { construirMorfemasBase, GRUPOS } from "./morfemas-base"
import formasWila from "../../../prisma/data/gramatica/formas_confirmadas_wila.json"
import verbosWila from "../../../prisma/data/gramatica/verbos_kwee_zij.json"

export class ErrorGramatica extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message)
  }
}

const VISIBLE = ["SEGUN_FUENTE", "VALIDADO"] as const
const CLASES_RAIZ = ["N", "VN", "Q", "V"] as const
const CLASES_VERBO = ["DESCRIPTIVO", "ACCION"] as const
const igual = (a: string, b: string) => normalizaForma(a).toLocaleLowerCase("es") === normalizaForma(b).toLocaleLowerCase("es")

/** Sustantivos que el paquete marcó como verbos de acción: se carga solo su clase de raíz. */
const SIN_CLASE_VERBO = new Set(["Casa", "Tierra", "Jigra", "Olla", "Piedra", "Sol"])
/**
 * Raíces cuyas formas no se cargan todavía: wẽe aparece como «tener hambre» en
 * las formas y como «querer» en la ficha; hay que decidir a qué ficha van.
 */
const RAICES_EN_ESPERA = new Set(["wẽe"])

type EscrituraWila = { id: string; fichaId: string; forma: string }

async function escriturasDe(db: PrismaClient, raices: string[]): Promise<EscrituraWila[]> {
  const claves = [...new Set(raices.map((r) => normalizaForma(r).toLocaleLowerCase("es")))]
  const filas = await db.escritura.findMany({
    where: { territorioId: "wila", eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] }, ficha: { eliminadoEn: null } },
    select: { id: true, fichaId: true, forma: true },
  })
  return filas.filter((f) => claves.includes(normalizaForma(f.forma).toLocaleLowerCase("es")))
}

/** Elige la escritura de una raíz; si hay homónimos, usa la glosa en español para decidir. */
async function elegir(db: PrismaClient, escrituras: EscrituraWila[], raiz: string, espanol?: string | null) {
  const mismas = escrituras.filter((e) => igual(e.forma, raiz))
  const fichas = [...new Set(mismas.map((e) => e.fichaId))]
  if (fichas.length === 1) return mismas[0]!
  if (fichas.length > 1 && espanol) {
    const g = await db.glosa.findFirst({ where: { fichaId: { in: fichas }, principal: true, texto: espanol }, select: { fichaId: true } })
    if (g) return mismas.find((e) => e.fichaId === g.fichaId) ?? null
  }
  return null
}

export type ReporteCarga = {
  morfemas: number
  clases: { cargadas: string[]; sinFicha: string[] }
  formas: { cargadas: number; yaEstaban: number; sinFicha: string[]; enEspera: number; noCoinciden: string[] }
}

/** Carga inicial (idempotente): morfemas, clase de los verbos y formas confirmadas de Kwẽe Zi'j. */
export async function cargarGramaticaInicial(db: PrismaClient, userId: string): Promise<ReporteCarga> {
  const rep: ReporteCarga = {
    morfemas: 0,
    clases: { cargadas: [], sinFicha: [] },
    formas: { cargadas: 0, yaEstaban: 0, sinFicha: [], enEspera: 0, noCoinciden: [] },
  }

  // 1) Sufijos y prefijos (solo si la tabla está vacía).
  if ((await db.morfema.count()) === 0) {
    const base = construirMorfemasBase()
    const fichasPieza = await escriturasDe(db, base.flatMap((m) => [m.forma, m.formaCorta ?? ""]).filter(Boolean))
    // Solo fichas del diccionario que son esta misma pieza (a', k…), no palabras que se escriben igual.
    const deFicha = (f: string | null) => {
      if (!f) return null
      const ids = [...new Set(fichasPieza.filter((e) => igual(e.forma, f)).map((e) => e.fichaId))]
      return ids.length === 1 ? ids[0]! : null
    }
    const piezas = await db.ficha.findMany({
      where: { id: { in: fichasPieza.map((e) => e.fichaId) }, categoriaId: { in: ["sufijo", "particula"] } },
      select: { id: true },
    })
    const esPieza = new Set(piezas.map((p) => p.id))
    await db.morfema.createMany({
      data: base.map((m) => {
        const id = deFicha(m.forma) ?? deFicha(m.formaCorta)
        return { ...m, fichaId: id && esPieza.has(id) ? id : null }
      }),
    })
    rep.morfemas = base.length
  }

  // 2) Clase de los verbos.
  type Verbo = { espanol: string; raiz: string; claseRaiz: string | null; claseVerbo: string | null; vocalImperfectivo: string | null; raizLarga: string | null; formasRegistradas: { forma: string; significado: string }[] }
  const verbos = verbosWila as Verbo[]
  type Forma = { forma: string; nota: string | null; rasgos: Rasgos }
  const formas = formasWila as Forma[]
  const escrituras = await escriturasDe(db, [...verbos.map((v) => v.raiz), ...formas.map((f) => String(f.rasgos.raiz ?? ""))])
  const espanolDeRaiz = new Map(verbos.map((v) => [normalizaForma(v.raiz).toLocaleLowerCase("es"), v.espanol]))
  for (const v of verbos) {
    const e = await elegir(db, escrituras, v.raiz, v.espanol)
    if (!e) {
      rep.clases.sinFicha.push(`${v.raiz} (${v.espanol})`)
      continue
    }
    await db.ficha.update({
      where: { id: e.fichaId },
      data: {
        claseRaiz: (CLASES_RAIZ as readonly string[]).includes(v.claseRaiz ?? "") ? (v.claseRaiz as (typeof CLASES_RAIZ)[number]) : null,
        claseVerbo:
          !SIN_CLASE_VERBO.has(v.espanol) && (CLASES_VERBO as readonly string[]).includes(v.claseVerbo ?? "")
            ? (v.claseVerbo as (typeof CLASES_VERBO)[number])
            : null,
        vocalImperfectivo: v.vocalImperfectivo,
        raizLarga: v.raizLarga,
        lexicoEstado: "SEGUN_FUENTE",
      },
    })
    rep.clases.cargadas.push(v.raiz)
  }

  // 3) Formas confirmadas por el equipo (+ los significados de la lista de verbos).
  const significado = new Map<string, string>()
  for (const v of verbos) for (const f of v.formasRegistradas) significado.set(normalizaForma(f.forma).toLocaleLowerCase("es"), f.significado)
  for (const f of formas) {
    const raiz = String(f.rasgos.raiz ?? "")
    if (RAICES_EN_ESPERA.has(normalizaForma(raiz).toLocaleLowerCase("es"))) {
      rep.formas.enEspera++
      continue
    }
    const e = await elegir(db, escrituras, raiz, espanolDeRaiz.get(normalizaForma(raiz).toLocaleLowerCase("es")))
    if (!e) {
      rep.formas.sinFicha.push(`${f.forma} (${raiz})`)
      continue
    }
    const forma = normalizaForma(f.forma)
    const ya = await db.formaGramatical.findFirst({ where: { escrituraId: e.id, forma }, select: { id: true } })
    if (ya) {
      rep.formas.yaEstaban++
      continue
    }
    const prop = propuestaMotor(f.rasgos)
    const coincide = coincideConMotor(forma, prop)
    if (coincide === false) rep.formas.noCoinciden.push(`${forma} (motor: ${prop})`)
    await db.formaGramatical.create({
      data: {
        escrituraId: e.id,
        forma,
        significado: significado.get(forma.toLocaleLowerCase("es")) ?? f.nota ?? null,
        rasgos: f.rasgos as object,
        propuestaMotor: prop,
        coincide,
        fuente: "Formas confirmadas por el equipo PIIYAAK",
        estado: "SEGUN_FUENTE",
        creadoPor: userId,
      },
    })
    rep.formas.cargadas++
  }
  return rep
}

export type FormaPublica = { id: string; forma: string; significado: string | null; rasgos: string; territorio: string | null; etiqueta: string }

/** Formas visibles de una ficha (todas sus escrituras). */
export async function formasDeFicha(db: PrismaClient, fichaId: string): Promise<FormaPublica[]> {
  const filas = await db.formaGramatical.findMany({
    where: { estado: { in: [...VISIBLE] }, escritura: { fichaId, eliminadoEn: null } },
    orderBy: [{ orden: "asc" }, { creadoEn: "asc" }],
    select: { id: true, forma: true, significado: true, rasgos: true, estado: true, escritura: { select: { territorioId: true, territorio: { select: { corto: true } } } } },
  })
  return filas.map((f) => ({
    id: f.id,
    forma: f.forma,
    significado: f.significado,
    rasgos: describirRasgos(f.rasgos as Rasgos),
    territorio: f.escritura.territorio?.corto ?? null,
    etiqueta:
      f.estado === "VALIDADO"
        ? "Validado"
        : f.escritura.territorioId && f.escritura.territorioId !== "wila"
          ? "Recopilación PIIYAAK"
          : "Propuesta PIIYAAK",
  }))
}

/** Sufijos y prefijos visibles, agrupados. */
export async function morfemasPublicos(db: PrismaClient) {
  const filas = await db.morfema.findMany({
    where: { eliminadoEn: null, estado: { in: [...VISIBLE] } },
    orderBy: [{ orden: "asc" }],
  })
  return GRUPOS.map((g) => ({ ...g, morfemas: filas.filter((m) => m.grupo === g.id) })).filter((g) => g.morfemas.length > 0)
}

/** Lo que el panel ve de una ficha: clase y formas (todas, con aviso del motor). */
export async function gramaticaDeFicha(db: PrismaClient, fichaId: string) {
  const f = await db.ficha.findUnique({
    where: { id: fichaId },
    select: {
      id: true,
      codigo: true,
      claseRaiz: true,
      claseVerbo: true,
      vocalImperfectivo: true,
      raizLarga: true,
      lexicoEstado: true,
      glosas: { where: { principal: true }, select: { texto: true }, take: 1 },
      escrituras: {
        where: { eliminadoEn: null },
        select: {
          id: true,
          forma: true,
          territorioId: true,
          principal: true,
          rasgos: true,
          formas: { orderBy: [{ orden: "asc" }, { creadoEn: "asc" }] },
        },
      },
    },
  })
  if (!f) throw new ErrorGramatica("No se encontró la ficha.", 404)
  return {
    ...f,
    spanish: f.glosas[0]?.texto ?? "",
    escrituras: f.escrituras.map(({ rasgos, ...e }) => ({
      ...e,
      verbo: verboDeRasgos(rasgos),
      formas: e.formas.map((x) => ({ ...x, rasgosTexto: describirRasgos(x.rasgos as Rasgos) })),
    })),
  }
}

export type CambiosClase = { claseRaiz?: string | null; claseVerbo?: string | null; vocalImperfectivo?: string | null; raizLarga?: string | null; lexicoEstado?: string }

export async function editarClase(db: PrismaClient, fichaId: string, c: CambiosClase) {
  const data: Record<string, unknown> = {}
  if (c.claseRaiz !== undefined) {
    if (c.claseRaiz && !(CLASES_RAIZ as readonly string[]).includes(c.claseRaiz)) throw new ErrorGramatica("Clase de raíz no válida.")
    data.claseRaiz = c.claseRaiz || null
  }
  if (c.claseVerbo !== undefined) {
    if (c.claseVerbo && !(CLASES_VERBO as readonly string[]).includes(c.claseVerbo)) throw new ErrorGramatica("Clase de verbo no válida.")
    data.claseVerbo = c.claseVerbo || null
  }
  if (c.vocalImperfectivo !== undefined) data.vocalImperfectivo = c.vocalImperfectivo?.trim().slice(0, 4) || null
  if (c.raizLarga !== undefined) data.raizLarga = c.raizLarga ? normalizaForma(c.raizLarga).slice(0, 60) : null
  if (c.lexicoEstado !== undefined) {
    if (!["BORRADOR", "SEGUN_FUENTE", "VALIDADO", "CAMBIOS_PEDIDOS"].includes(c.lexicoEstado)) throw new ErrorGramatica("Estado no válido.")
    data.lexicoEstado = c.lexicoEstado
  }
  await db.ficha.update({ where: { id: fichaId }, data })
  return { id: fichaId }
}

export type NuevaForma = { escrituraId: string; forma: string; significado?: string | null; rasgos?: Rasgos | null; fuente?: string | null }

/** Registra una forma dicha por un hablante; el motor solo opina (aviso si no coincide). */
export async function agregarForma(db: PrismaClient, n: NuevaForma, userId: string) {
  const forma = normalizaForma(n.forma ?? "")
  if (!forma) throw new ErrorGramatica("Escribe la forma.")
  const esc = await db.escritura.findFirst({ where: { id: n.escrituraId, eliminadoEn: null }, select: { id: true, forma: true } })
  if (!esc) throw new ErrorGramatica("No se encontró la escritura.", 404)
  const rasgos = n.rasgos && typeof n.rasgos === "object" ? { raiz: esc.forma.toLocaleLowerCase("es"), ...n.rasgos } : null
  const prop = rasgos ? propuestaMotor(rasgos) : null
  return db.formaGramatical.create({
    data: {
      escrituraId: esc.id,
      forma,
      significado: n.significado?.trim() || null,
      rasgos: rasgos ?? undefined,
      propuestaMotor: prop,
      coincide: coincideConMotor(forma, prop),
      fuente: n.fuente?.trim() || null,
      estado: "SEGUN_FUENTE",
      creadoPor: userId,
    },
  })
}

export async function editarForma(db: PrismaClient, id: string, c: { forma?: string; significado?: string | null; estado?: string }) {
  const actual = await db.formaGramatical.findUnique({ where: { id } })
  if (!actual) throw new ErrorGramatica("No se encontró la forma.", 404)
  const data: Record<string, unknown> = {}
  if (c.forma !== undefined) {
    const forma = normalizaForma(c.forma)
    if (!forma) throw new ErrorGramatica("La forma no puede quedar vacía.")
    data.forma = forma
    data.coincide = coincideConMotor(forma, actual.propuestaMotor)
  }
  if (c.significado !== undefined) data.significado = c.significado?.trim() || null
  if (c.estado !== undefined) {
    if (!["SEGUN_FUENTE", "VALIDADO", "CAMBIOS_PEDIDOS", "RETIRADO"].includes(c.estado)) throw new ErrorGramatica("Estado no válido.")
    data.estado = c.estado
  }
  return db.formaGramatical.update({ where: { id }, data })
}

/**
 * Importa formas desde una hoja (CSV con encabezados): raiz, forma, significado
 * y, opcionales, persona, modo, dist, neg, vol, fuente. Solo Kwẽe Zi'j por ahora.
 */
export async function importarCsv(db: PrismaClient, texto: string, userId: string) {
  const lineas = texto.replace(/\r/g, "").split("\n").filter((l) => l.trim())
  if (lineas.length < 2) throw new ErrorGramatica("La hoja está vacía.")
  const sep = lineas[0]!.includes(";") ? ";" : ","
  const cab = lineas[0]!.split(sep).map((c) => c.trim().toLowerCase())
  if (!cab.includes("raiz") || !cab.includes("forma")) throw new ErrorGramatica("La hoja necesita las columnas «raiz» y «forma».")
  const filas = lineas.slice(1).map((l) => Object.fromEntries(l.split(sep).map((v, i) => [cab[i], v.trim()])) as Record<string, string>)
  const escrituras = await escriturasDe(db, filas.map((f) => f.raiz ?? ""))
  const rep = { cargadas: 0, sinFicha: [] as string[], noCoinciden: [] as string[] }
  for (const f of filas) {
    if (!f.forma || !f.raiz) continue
    const e = await elegir(db, escrituras, f.raiz)
    if (!e) {
      rep.sinFicha.push(`${f.forma} (${f.raiz})`)
      continue
    }
    const rasgos: Rasgos = { raiz: f.raiz.toLocaleLowerCase("es") }
    for (const k of ["persona", "modo", "dist", "vol", "fase", "der", "larga"]) if (f[k]) rasgos[k] = f[k]
    if (f.neg && /^(1|si|sí|true)$/i.test(f.neg)) rasgos.neg = true
    const r = await agregarForma(db, { escrituraId: e.id, forma: f.forma, significado: f.significado, rasgos, fuente: f.fuente || "Hoja importada" }, userId)
    if (r.coincide === false) rep.noCoinciden.push(`${r.forma} (motor: ${r.propuestaMotor})`)
    rep.cargadas++
  }
  return rep
}

/** Todos los sufijos y prefijos para el panel (incluye archivados al final). */
export async function morfemasAdmin(db: PrismaClient) {
  return db.morfema.findMany({ where: { eliminadoEn: null }, orderBy: [{ grupo: "asc" }, { orden: "asc" }] })
}

export type CambiosMorfema = { forma?: string; formaCorta?: string | null; significado?: string; ejemplo?: string | null; estado?: string; /** Ficha del diccionario de esta pieza: ahí van su explicación y su audio. */ fichaId?: string | null }

/** Corregir un sufijo o prefijo: forma, significado, ejemplo o estado (RETIRADO = archivado). */
export async function editarMorfema(db: PrismaClient, id: string, c: CambiosMorfema) {
  const data: Record<string, unknown> = {}
  if (c.forma !== undefined) {
    const f = normalizaForma(c.forma).slice(0, 60)
    if (!f) throw new ErrorGramatica("La forma no puede quedar vacía.")
    data.forma = f
  }
  if (c.formaCorta !== undefined) data.formaCorta = c.formaCorta ? normalizaForma(c.formaCorta).slice(0, 60) : null
  if (c.significado !== undefined) {
    if (!c.significado.trim()) throw new ErrorGramatica("Escribe el significado.")
    data.significado = c.significado.trim().slice(0, 190)
  }
  if (c.ejemplo !== undefined) data.ejemplo = c.ejemplo ? normalizaForma(c.ejemplo).slice(0, 190) : null
  if (c.estado !== undefined) {
    if (!["SEGUN_FUENTE", "VALIDADO", "CAMBIOS_PEDIDOS", "RETIRADO"].includes(c.estado)) throw new ErrorGramatica("Estado no válido.")
    data.estado = c.estado
  }
  if (c.fichaId !== undefined) {
    if (c.fichaId && !(await db.ficha.findFirst({ where: { id: c.fichaId, eliminadoEn: null }, select: { id: true } }))) throw new ErrorGramatica("No se encontró la ficha.", 404)
    data.fichaId = c.fichaId || null
  }
  const existe = await db.morfema.findUnique({ where: { id }, select: { id: true } })
  if (!existe) throw new ErrorGramatica("No se encontró la pieza.", 404)
  return db.morfema.update({ where: { id }, data })
}

export type NuevoMorfema = {
  forma: string
  formaCorta?: string | null
  tipo?: string
  grupo: string
  rasgo?: string
  significado: string
  territorioId?: string | null
  ejemplo?: string | null
}

const GRUPOS_MORFEMA = ["persona", "negacion", "voluntad", "tiempo", "fase", "modo", "derivacion-verbo", "derivacion-nombre", "caso"]

/** Agrega una pieza nueva (sufijo o prefijo). Queda «según la fuente» hasta que se valide. */
export async function crearMorfema(db: PrismaClient, m: NuevoMorfema) {
  const forma = normalizaForma(m.forma ?? "").slice(0, 60)
  if (!forma) throw new ErrorGramatica("Escribe la forma de la pieza.")
  if (!GRUPOS_MORFEMA.includes(m.grupo)) throw new ErrorGramatica("Grupo no válido.")
  if (!m.significado?.trim()) throw new ErrorGramatica("Escribe el significado.")
  const tipo = ["sufijo", "prefijo", "circunfijo"].includes(m.tipo ?? "") ? m.tipo! : "sufijo"
  const orden = (await db.morfema.count({ where: { grupo: m.grupo } })) + 1
  return db.morfema.create({
    data: {
      forma,
      formaCorta: m.formaCorta ? normalizaForma(m.formaCorta).slice(0, 60) : null,
      tipo,
      grupo: m.grupo,
      rasgo: (m.rasgo ?? "").trim().slice(0, 40) || m.grupo.toUpperCase().slice(0, 12),
      significado: m.significado.trim().slice(0, 190),
      territorioId: m.territorioId || null,
      ejemplo: m.ejemplo ? normalizaForma(m.ejemplo).slice(0, 190) : null,
      orden,
    },
    select: { id: true },
  })
}

export type VerboPublico = { id: string; forma: string; spanish: string; claseVerbo: string | null; vocalImperfectivo: string | null; raizLarga: string | null; verbo?: DatosVerbo }

/** Verbos con clase registrada, con la forma y los datos de un territorio. */
export async function verbosConClase(db: PrismaClient, fichaId?: string, territorioId = "wila"): Promise<VerboPublico[]> {
  const filas = await db.ficha.findMany({
    where: { eliminadoEn: null, claseVerbo: { not: null }, ...(fichaId ? { id: fichaId } : {}) },
    select: {
      id: true,
      claseVerbo: true,
      vocalImperfectivo: true,
      raizLarga: true,
      glosas: { where: { principal: true }, select: { texto: true }, take: 1 },
      escrituras: { where: { territorioId, eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } }, select: { forma: true, principal: true, rasgos: true } },
    },
  })
  return filas
    .map((f) => {
      const e = f.escrituras.find((x) => verboDeRasgos(x.rasgos)) ?? f.escrituras.find((x) => x.principal) ?? f.escrituras[0]
      const verbo = verboDeRasgos(e?.rasgos)
      return {
        id: f.id,
        forma: e?.forma ?? "",
        spanish: significadoDe(e?.rasgos) ?? f.glosas[0]?.texto ?? "",
        claseVerbo: f.claseVerbo,
        // La vocal de la ficha es la de Kwẽe Zi'j: no vale para otro territorio.
        vocalImperfectivo: verbo ? (verbo.vocal ?? null) : territorioId === "wila" ? f.vocalImperfectivo : null,
        raizLarga: f.raizLarga,
        ...(verbo ? { verbo } : {}),
      }
    })
    // Fuera de Kwẽe Zi'j solo se conjuga lo que ese territorio haya registrado.
    .filter((v) => v.forma && (territorioId === "wila" || v.verbo))
    .sort((a, b) => a.spanish.localeCompare(b.spanish, "es"))
}

/** Lo que se sabe de una pieza: qué es, su entrada en «Sufijos y prefijos», su ficha y su audio. */
export type PiezaExplicada = { nombre: string; morfemaId: string | null; fichaId: string | null; audio: string | null }
export type FichaCercana = { id: string; forma: string; spanish: string }
export type ConjugacionesFicha = {
  territorioId: string
  grupos: GrupoConjugacion[]
  /** clavePieza(…) → explicación. */
  piezas: Record<string, PiezaExplicada>
  /** Piiy → Piiynas (estudiante), si tiene ficha propia. */
  agente: FichaCercana | null
  /** Piiynas → Piiy (aprender). */
  vieneDe: FichaCercana | null
  /** Con sufijos de nombre: Alkunxak (con perro), Tasxuh (desde abajo). */
  nombre: Conjugacion[]
  /** La palabra partida, si trae un sufijo de lugar: Tasxt = tasx + t. */
  partes: Pieza[] | null
}

const MORFEMA_BREVE = { id: true, forma: true, formaCorta: true, grupo: true, rasgo: true, territorioId: true, fichaId: true } as const

/** Conjugaciones que arman las reglas para el verbo de una ficha, con la explicación de cada pieza. */
export async function conjugacionesDeFicha(db: PrismaClient, fichaId: string, territorioId = "wila"): Promise<ConjugacionesFicha> {
  const guardado = await perfilDe(db, territorioId)
  // Una plantilla no se publica: serían formas de otro territorio.
  const enUso = guardado?.estado === "EN_USO" ? guardado : null
  const t = enUso ? territorioId : "wila"
  const perfil = (enUso ?? (await perfilDe(db, "wila")))!.perfil
  const [v] = await verbosConClase(db, fichaId, t)
  if (!v) {
    const [vieneDe, n] = await Promise.all([verboDeAgente(db, fichaId, t, perfil), t === "wila" ? nombresConSufijos(db, fichaId) : []])
    const nombre = n[0]?.formas ?? []
    const partes = n[0]?.partes ?? null
    const todas = [...nombre.flatMap((f) => f.piezas ?? []), ...(partes ?? [])]
    const morfemas = todas.length ? await db.morfema.findMany({ where: { eliminadoEn: null, estado: { in: [...VISIBLE] } }, select: MORFEMA_BREVE }) : []
    return { territorioId: t, grupos: [], piezas: await explicar(db, todas, morfemas, t, null), agente: null, vieneDe, nombre, partes }
  }
  const grupos = conjugar(v, perfil)
  const [morfemas, propia] = await Promise.all([
    db.morfema.findMany({ where: { eliminadoEn: null, estado: { in: [...VISIBLE] } }, select: MORFEMA_BREVE }),
    db.dictionaryWord.findUnique({ where: { id: fichaId }, select: { audioUrl: true } }),
  ])
  const raiz = raizDe(v)
  const piezas = await explicar(db, grupos.flatMap((g) => g.formas.flatMap((f) => f.piezas ?? [])), morfemas, t, igual(raiz, v.forma) && t === "wila" && propia?.audioUrl ? { texto: raiz, url: propia.audioUrl } : null)
  const forma = grupos.find((g) => g.id === "agente")?.formas[0]?.forma
  return { territorioId: t, grupos, piezas, agente: forma ? await fichaConForma(db, forma, t, fichaId) : null, vieneDe: null, nombre: [], partes: null }
}

/** Nombre, entrada en «Sufijos y prefijos», ficha y audio de cada pieza. */
async function explicar(db: PrismaClient, todas: Pieza[], morfemas: MorfemaBreve[], t: string, audioRaiz: { texto: string; url: string } | null): Promise<Record<string, PiezaExplicada>> {
  const vistas = new Map<string, { pieza: Pieza; m: MorfemaBreve | null }>()
  for (const p of todas) {
    const k = clavePieza(p)
    if (!vistas.has(k)) vistas.set(k, { pieza: p, m: morfemaDe(p, morfemas, t) })
  }
  const ids = [...new Set([...vistas.values()].map((x) => x.m?.fichaId).filter((x): x is string => Boolean(x)))]
  const audios = new Map((ids.length ? await db.dictionaryWord.findMany({ where: { id: { in: ids } }, select: { id: true, audioUrl: true } }) : []).map((w) => [w.id, w.audioUrl]))
  return Object.fromEntries(
    [...vistas].map(([k, { pieza, m }]): [string, PiezaExplicada] => [
      k,
      {
        nombre: nombrePieza(pieza),
        morfemaId: m?.id ?? null,
        fichaId: m?.fichaId ?? null,
        audio: pieza.clave === "raiz" ? (audioRaiz && igual(pieza.texto, audioRaiz.texto) ? audioRaiz.url : null) : ((m?.fichaId && audios.get(m.fichaId)) || null),
      },
    ])
  )
}

/** Sustantivos y adverbios de Kwẽe Zi'j con los sufijos que ya se conocen (todos, o el de una ficha). */
export async function nombresConSufijos(db: PrismaClient, fichaId?: string) {
  const filas = await db.ficha.findMany({
    where: { eliminadoEn: null, estado: { in: [...VISIBLE] }, categoriaId: { in: ["sustantivo", "adverbio"] }, ...(fichaId ? { id: fichaId } : {}) },
    select: {
      id: true,
      categoriaId: true,
      glosas: { where: { principal: true }, select: { texto: true }, take: 1 },
      temas: { select: { tema: { select: { nombre: true } } } },
      escrituras: { where: { territorioId: "wila", eliminadoEn: null, estado: { in: [...VISIBLE] } }, orderBy: { principal: "desc" }, select: { forma: true, rasgos: true }, take: 1 },
    },
  })
  return filas.flatMap((f) => {
    const e = f.escrituras[0]
    if (!e) return []
    const n = { forma: e.forma, spanish: significadoDe(e.rasgos) ?? f.glosas[0]?.texto ?? "", categoria: f.categoriaId, esLugar: f.temas.some((t) => /^lugares$/i.test(t.tema.nombre)) || igual(e.forma, "yat") }
    return [{ id: f.id, formas: formasDeNombre(n), partes: partirLugar(n) }]
  })
}

async function fichaConForma(db: PrismaClient, forma: string, territorioId: string, menos: string): Promise<FichaCercana | null> {
  const filas = await db.escritura.findMany({
    where: { formaBusqueda: claveBusqueda(forma), territorioId, fichaId: { not: menos }, eliminadoEn: null, estado: { in: [...VISIBLE] }, ficha: { eliminadoEn: null } },
    select: { fichaId: true, forma: true },
  })
  const e = filas.find((x) => igual(x.forma, forma))
  const w = e && (await db.dictionaryWord.findFirst({ where: { id: e.fichaId, status: "PUBLISHED" }, select: { spanish: true } }))
  return e && w ? { id: e.fichaId, forma: e.forma, spanish: w.spanish } : null
}

/** El verbo del que sale «el que lo hace» (Piiynas → Piiy). */
async function verboDeAgente(db: PrismaClient, fichaId: string, territorioId: string, perfil: PerfilVerbal): Promise<FichaCercana | null> {
  const e = await db.escritura.findFirst({
    where: { fichaId, territorioId, formaBusqueda: { endsWith: claveBusqueda(perfil.agente) }, eliminadoEn: null, estado: { in: [...VISIBLE] } },
    select: { forma: true },
  })
  if (!e) return null
  for (const v of await verbosConClase(db, undefined, territorioId)) {
    const a = conjugar(v, perfil).find((g) => g.id === "agente")?.formas[0]?.forma
    if (a && igual(a, e.forma)) return { id: v.id, forma: v.forma, spanish: v.spanish }
  }
  return null
}

/** Las terminaciones de un territorio y cuáles ya tienen explicación, ficha y audio (panel). */
export async function piezasDeTerritorio(db: PrismaClient, territorioId: string) {
  const r = await perfilDe(db, territorioId)
  if (!r) return []
  const morfemas = await db.morfema.findMany({ where: { eliminadoEn: null, estado: { notIn: ["RETIRADO", "RECHAZADO"] } }, select: MORFEMA_BREVE })
  const lista = piezasDelPerfil(r.perfil).map((p) => ({ p, m: morfemaDe(p, morfemas, territorioId) }))
  const ids = lista.map((x) => x.m?.fichaId).filter((x): x is string => Boolean(x))
  const conAudio = new Set((ids.length ? await db.dictionaryWord.findMany({ where: { id: { in: ids }, audioUrl: { not: null } }, select: { id: true } }) : []).map((w) => w.id))
  return lista.map(({ p, m }) => ({ texto: p.texto, clave: p.clave, persona: p.persona ?? null, nombre: nombrePieza(p), morfemaId: m?.id ?? null, fichaId: m?.fichaId ?? null, audio: Boolean(m?.fichaId && conAudio.has(m.fichaId)) }))
}
