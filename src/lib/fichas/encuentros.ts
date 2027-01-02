/**
 * Encuentros: el taller abierto para que cada participante revise las fichas
 * desde su celular. Sus respuestas no cambian ninguna ficha: el equipo las
 * lee, ajusta y lleva lo pendiente al siguiente encuentro.
 */
import type { PrismaClient } from "@prisma/client"
import { aporteVacio, cuenta, estadoDeFicha, leerAporte, type Aporte } from "./aportes"
import { ErrorSugerencia } from "./sugerencias"
import { crearTaller, puedeOrganizar } from "./talleres"

type Db = PrismaClient
type Usuario = { id: string; role?: string | null }

/** El significado que usa ese territorio, si es distinto del general. */
const significado = (rasgos: unknown) => {
  const s = rasgos && typeof rasgos === "object" ? (rasgos as { significado?: unknown }).significado : null
  return typeof s === "string" && s.trim() ? s.trim() : null
}

/** Las fichas de la agenda como se ven en pantalla: la forma de este territorio. */
async function fichasDe(db: Db, tallerId: string, territorioId: string) {
  const agenda = await db.tallerFicha.findMany({ where: { tallerId }, orderBy: { orden: "asc" } })
  const ids = agenda.map((a) => a.fichaId)
  const [fichas, words] = await Promise.all([
    db.ficha.findMany({
      where: { id: { in: ids }, eliminadoEn: null },
      select: {
        id: true,
        glosas: { where: { eliminadoEn: null }, orderBy: { principal: "desc" }, take: 1, select: { texto: true } },
        escrituras: { where: { eliminadoEn: null, estado: { not: "RETIRADO" } }, orderBy: [{ principal: "desc" }, { creadoEn: "asc" }], select: { forma: true, territorioId: true, rasgos: true } },
      },
    }),
    db.dictionaryWord.findMany({ where: { id: { in: ids } }, select: { id: true, audioUrl: true, illustrationUrl: true, culturalContext: true } }),
  ])
  const f = new Map(fichas.map((x) => [x.id, x]))
  const w = new Map(words.map((x) => [x.id, x]))
  return agenda.flatMap((a) => {
    const ficha = f.get(a.fichaId)
    if (!ficha) return []
    const propia = ficha.escrituras.find((e) => e.territorioId === territorioId) ?? ficha.escrituras[0]
    const word = w.get(a.fichaId)
    return [
      {
        id: a.fichaId,
        nasa: propia?.forma ?? "",
        espanol: significado(propia?.rasgos) ?? ficha.glosas[0]?.texto ?? "",
        dibujoUrl: word?.illustrationUrl ?? null,
        audioUrl: word?.audioUrl ?? null,
        contexto: word?.culturalContext ?? null,
        resumenContexto: a.resumenContexto,
      },
    ]
  })
}

const soloAporte = (a: Aporte): Aporte => ({
  dibujo: a.dibujo,
  nasa: a.nasa,
  espanol: a.espanol,
  formaSugerida: a.formaSugerida,
  espanolSugerido: a.espanolSugerido,
  comentarioDibujo: a.comentarioDibujo,
  comentarioNasa: a.comentarioNasa,
  comentarioEspanol: a.comentarioEspanol,
  contexto: a.contexto,
  omitida: a.omitida,
})

/** Encuentros abiertos, para entrar desde la web o la app. */
export async function encuentrosAbiertos(db: Db) {
  const l = await db.taller.findMany({ where: { abierto: true }, orderBy: { fecha: "desc" }, take: 20, include: { _count: { select: { agenda: true } } } })
  const t = new Map((await db.territorio.findMany({ select: { id: true, corto: true } })).map((x) => [x.id, x.corto]))
  return l.map((x) => ({ id: x.id, titulo: x.titulo, territorio: t.get(x.territorioId) ?? x.territorioId, fecha: x.fecha, lugar: x.lugar, fichas: x._count.agenda }))
}

/** Lo que ve un participante: las fichas y lo que él ya respondió. */
export async function encuentroParaParticipar(db: Db, user: Usuario, id: string) {
  const t = await db.taller.findUnique({ where: { id } })
  if (!t) throw new ErrorSugerencia("El encuentro no existe", 404)
  if (!t.abierto && !(await puedeOrganizar(db, user, t.territorioId))) throw new ErrorSugerencia("Este encuentro todavía no está abierto", 403)
  const [fichas, mios, terr] = await Promise.all([
    fichasDe(db, id, t.territorioId),
    db.aporteTaller.findMany({ where: { tallerId: id, userId: user.id } }),
    db.territorio.findUnique({ where: { id: t.territorioId }, select: { corto: true } }),
  ])
  const m = new Map(mios.map((a) => [a.fichaId, soloAporte(a as unknown as Aporte)]))
  return {
    id,
    titulo: t.titulo,
    territorio: terr?.corto ?? "",
    lugar: t.lugar,
    abierto: t.abierto,
    fichas: fichas.map((f) => ({ id: f.id, nasa: f.nasa, espanol: f.espanol, dibujoUrl: f.dibujoUrl, audioUrl: f.audioUrl, contexto: f.contexto, mio: m.get(f.id) ?? null })),
  }
}

/** Guarda (o corrige) la respuesta de una persona sobre una ficha. */
export async function guardarAporte(db: Db, user: Usuario, tallerId: string, fichaId: string, x: unknown) {
  const t = await db.taller.findUnique({ where: { id: tallerId }, select: { abierto: true } })
  if (!t) throw new ErrorSugerencia("El encuentro no existe", 404)
  if (!t.abierto) throw new ErrorSugerencia("Este encuentro está cerrado", 409)
  if (!(await db.tallerFicha.findUnique({ where: { tallerId_fichaId: { tallerId, fichaId } }, select: { fichaId: true } })))
    throw new ErrorSugerencia("Esa palabra no está en este encuentro", 404)
  const a = leerAporte(x)
  const clave = { tallerId, fichaId, userId: user.id }
  if (aporteVacio(a)) {
    await db.aporteTaller.deleteMany({ where: clave })
    return null
  }
  await db.aporteTaller.upsert({ where: { tallerId_fichaId_userId: clave }, create: { ...clave, ...a }, update: a })
  return a
}

async function organiza(db: Db, user: Usuario, id: string) {
  const t = await db.taller.findUnique({ where: { id } })
  if (!t) throw new ErrorSugerencia("El encuentro no existe", 404)
  if (!(await puedeOrganizar(db, user, t.territorioId))) throw new ErrorSugerencia("Solo quien organiza puede ver esto", 403)
  return t
}

/** Todas las respuestas, ordenadas para ajustar: primero lo que tiene comentarios. */
export async function respuestas(db: Db, user: Usuario, id: string) {
  const t = await organiza(db, user, id)
  const [fichas, aportes] = await Promise.all([fichasDe(db, id, t.territorioId), db.aporteTaller.findMany({ where: { tallerId: id }, orderBy: { creadoEn: "asc" } })])
  const personas = new Map(
    (await db.user.findMany({ where: { id: { in: [...new Set(aportes.map((a) => a.userId))] } }, select: { id: true, name: true } })).map((u) => [u.id, u.name || "Sin nombre"])
  )
  const orden = { CON_COMENTARIOS: 0, SIN_REVISAR: 1, ACEPTADA: 2 }
  return {
    id,
    titulo: t.titulo,
    fecha: t.fecha,
    abierto: t.abierto,
    participantes: personas.size,
    fichas: fichas
      .map((f) => {
        const suyos = aportes.filter((a) => a.fichaId === f.id)
        const limpios = suyos.map((a) => soloAporte(a as unknown as Aporte))
        return {
          ...f,
          estado: estadoDeFicha(limpios, !!f.dibujoUrl),
          dibujo: cuenta(limpios, "dibujo"),
          nasaVotos: cuenta(limpios, "nasa"),
          espanolVotos: cuenta(limpios, "espanol"),
          omitidas: limpios.filter((a) => a.omitida).length,
          aportes: suyos.filter((a) => !a.omitida).map((a) => ({ id: a.id, persona: personas.get(a.userId) ?? "Cuenta borrada", ...soloAporte(a as unknown as Aporte) })),
        }
      })
      .sort((a, b) => orden[a.estado] - orden[b.estado]),
  }
}

/** Abrir o cerrar, poner título y guardar el resumen de contexto de una ficha. */
export async function ajustarEncuentro(db: Db, user: Usuario, id: string, b: Record<string, unknown>) {
  await organiza(db, user, id)
  if (typeof b.fichaId === "string" && typeof b.resumenContexto === "string") {
    await db.tallerFicha.updateMany({ where: { tallerId: id, fichaId: b.fichaId }, data: { resumenContexto: b.resumenContexto.trim().slice(0, 4000) || null } })
    return
  }
  const data: { abierto?: boolean; titulo?: string | null } = {}
  if (typeof b.abierto === "boolean") {
    if (b.abierto && !(await db.tallerFicha.count({ where: { tallerId: id } }))) throw new ErrorSugerencia("Agrega palabras antes de abrirlo")
    data.abierto = b.abierto
  }
  if (typeof b.titulo === "string") data.titulo = b.titulo.trim().slice(0, 120) || null
  await db.taller.update({ where: { id }, data })
}

/** El siguiente encuentro: lo que quedó con comentarios o sin revisar. Se hace una sola vez. */
export async function siguienteEncuentro(db: Db, user: Usuario, id: string, p: { fecha: string; lugar?: string }) {
  const t = await organiza(db, user, id)
  if (await db.taller.findFirst({ where: { anteriorId: id }, select: { id: true } })) throw new ErrorSugerencia("El siguiente encuentro ya está creado", 409)
  const pendientes = (await respuestas(db, user, id)).fichas.filter((f) => f.estado !== "ACEPTADA").map((f) => f.id)
  if (!pendientes.length) throw new ErrorSugerencia("No quedó ninguna palabra pendiente")
  const n = await crearTaller(db, user, { territorioId: t.territorioId, fecha: p.fecha, lugar: p.lugar, fichaIds: pendientes })
  await db.taller.update({ where: { id: n.id }, data: { anteriorId: id, titulo: t.titulo ? `${t.titulo} (pendientes)`.slice(0, 120) : null } })
  return { id: n.id, fichas: pendientes.length }
}
