/**
 * Cambio de almacenamiento: reemplaza la dirección base de los archivos
 * (p. ej. https://pub-viejo.r2.dev → https://pub-nuevo.r2.dev) en todo lo que
 * guarda URLs completas: palabras (audio, ilustración), portadas de cursos y
 * el contenido de las lecciones. Los MediaAsset guardan solo la clave y no
 * cambian. Con aplicar=false solo cuenta.
 */
import type { Prisma, PrismaClient } from "@prisma/client"

const limpia = (u: string) => u.trim().replace(/\/+$/, "")

export async function cambiarBase(db: PrismaClient, deRaw: string, aRaw: string, aplicar: boolean) {
  const de = limpia(deRaw)
  const a = limpia(aRaw)
  if (!/^https:\/\//.test(de) || !/^https:\/\//.test(a) || de === a) throw new Error("Direcciones no válidas")
  const cambia = (s: string | null) => (s && s.startsWith(de + "/") ? a + s.slice(de.length) : null)

  const palabras = await db.dictionaryWord.findMany({
    where: { OR: [{ audioUrl: { startsWith: de + "/" } }, { illustrationUrl: { startsWith: de + "/" } }] },
    select: { id: true, audioUrl: true, illustrationUrl: true },
  })
  const cursos = await db.course.findMany({ where: { coverImage: { startsWith: de + "/" } }, select: { id: true, coverImage: true } })
  const lecciones = (await db.lesson.findMany({ select: { id: true, content: true } })).filter((l) =>
    JSON.stringify(l.content ?? null).includes(de + "/")
  )
  const resumen = { palabras: palabras.length, cursos: cursos.length, lecciones: lecciones.length }
  if (!aplicar) return { aplicado: false, ...resumen }

  for (const w of palabras) {
    await db.dictionaryWord.update({
      where: { id: w.id },
      data: {
        ...(cambia(w.audioUrl) ? { audioUrl: cambia(w.audioUrl) } : {}),
        ...(cambia(w.illustrationUrl) ? { illustrationUrl: cambia(w.illustrationUrl) } : {}),
      },
    })
  }
  for (const c of cursos) await db.course.update({ where: { id: c.id }, data: { coverImage: cambia(c.coverImage) } })
  for (const l of lecciones) {
    const texto = JSON.stringify(l.content).split(de + "/").join(a + "/")
    await db.lesson.update({ where: { id: l.id }, data: { content: JSON.parse(texto) as Prisma.InputJsonValue } })
  }
  return { aplicado: true, ...resumen }
}
