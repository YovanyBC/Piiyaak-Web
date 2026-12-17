/**
 * Lo que el público ve de una ficha (fase 5): sello de validación, otras
 * traducciones, cómo se escribe en cada territorio y temas. Se lee de las
 * tablas de fichas; si la palabra aún no tiene ficha devuelve null y la
 * página se muestra como antes.
 */
import type { PrismaClient } from "@prisma/client"

const VISIBLE = ["VALIDADO", "SEGUN_FUENTE"] as const
const visible = (e: string) => (VISIBLE as readonly string[]).includes(e)

export type Sello = {
  tipo: "VALIDADO" | "SEGUN_FUENTE"
  texto: string
  fuente: string | null
  /** Código de la fuente (S01…): enlaza a /fuentes#S01. */
  codigo?: string | null
  /** Explicación de la fuente (de dónde viene y quién la recopiló). */
  detalle?: string | null
}

export type FichaPublica = {
  codigo: string
  sello: Sello
  categoria: string | null
  glosas: string[] // otras traducciones al español (sin la principal)
  escrituras: {
    forma: string
    territorio: string | null // nombre visible: «Kwẽe Zi'j (Resguardo Indígena de Huila)»
    territorioId: string | null
    alfabeto: string
    principal: boolean
    sello: Sello
  }[]
  temas: string[]
  prestamoLengua: string | null
}

type FuenteFila = { codigo: string; corto: string; nombre: string; permisos: string | null } | null | undefined

function sello(estado: string, fuente: FuenteFila): Sello {
  return estado === "VALIDADO"
    ? { tipo: "VALIDADO", texto: "Validado por la comunidad", fuente: null, detalle: null }
    : {
        tipo: "SEGUN_FUENTE",
        texto: fuente ? `Fuente: ${fuente.corto}` : "Según la fuente",
        fuente: fuente?.corto ?? null,
        codigo: fuente?.codigo ?? null,
        detalle: fuente ? [fuente.nombre, fuente.permisos].filter(Boolean).join(". ") : null,
      }
}

export async function fichaPublica(db: PrismaClient, id: string): Promise<FichaPublica | null> {
  const f = await db.ficha.findUnique({
    where: { id },
    include: {
      categoria: { select: { nombre: true } },
      glosas: { where: { eliminadoEn: null } },
      escrituras: {
        where: { eliminadoEn: null },
        include: { territorio: { select: { nombre: true } }, fuente: { select: { codigo: true, corto: true, nombre: true, permisos: true } } },
      },
      temas: { include: { tema: { include: { padre: { select: { nombre: true } } } } } },
    },
  })
  if (!f || !visible(f.estado) || f.eliminadoEn) return null
  const escrituras = f.escrituras
    .filter((e) => visible(e.estado))
    .sort((a, b) => Number(b.principal) - Number(a.principal))
  const fuentePrincipal = escrituras[0]?.fuente ?? null
  return {
    codigo: f.codigo,
    // El sello sigue a la escritura principal: es lo que la comunidad valida.
    sello: sello(escrituras[0]?.estado ?? f.estado, fuentePrincipal),
    categoria: f.categoria?.nombre ?? null,
    glosas: f.glosas.filter((g) => visible(g.estado) && !g.principal).map((g) => g.texto),
    escrituras: escrituras.map((e) => ({
      forma: e.forma,
      territorio: e.territorio?.nombre ?? null,
      territorioId: e.territorioId,
      alfabeto: e.alfabeto,
      principal: e.principal,
      sello: sello(e.estado, e.fuente),
    })),
    temas: f.temas
      .map((t) => (t.tema.padre ? `${t.tema.padre.nombre} › ${t.tema.nombre}` : t.tema.nombre))
      .sort((a, b) => a.localeCompare(b, "es")),
    prestamoLengua: f.prestamoLengua,
  }
}
