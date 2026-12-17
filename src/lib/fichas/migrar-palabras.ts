/**
 * Fase 2 del plan (docs/modelo-fichas.md): convierte las filas actuales de
 * `DictionaryWord` en el modelo por conceptos. Función PURA: arma un plan de
 * filas a crear y una lista de casos para revisión humana. No une nada solo.
 *
 * - Ficha.id = DictionaryWord.id (favoritas, historial y app siguen igual).
 * - Lo publicado entra como SEGUN_FUENTE (visible, pendiente de validación
 *   comunitaria); borradores como BORRADOR; archivadas como RETIRADO.
 * - «Contexto cultural» se reparte: «Animal - Mamífero salvaje» pasa a temas;
 *   «Palabra … dialecto Wila» ya es el territorio y se descarta.
 */
import {
  claveBusqueda,
  marcasAjenas,
  normalizaForma,
  separaMarcas,
  slugify,
  type Marca,
} from "../nasa-yuwe/normaliza"

export type PalabraOrigen = {
  id: string
  spanish: string
  nasaYuwe: string
  category: string | null
  culturalContext: string | null
  examples: string | null
  audioUrl: string | null
  illustrationUrl: string | null
  status: string
  createdAt: Date | string
}

export type MediaRef = { id: string; objectKey: string; filename: string }

export type Estado = "BORRADOR" | "SEGUN_FUENTE" | "RETIRADO"

export type TipoCaso =
  | "MISMA_ESCRITURA" // igual forma en Nasa Yuwe, significados distintos
  | "MISMO_ESPANOL" // un concepto con dos escrituras (¿variante o sinónimo?)
  | "DUPLICADO" // español y Nasa Yuwe iguales
  | "ALFABETO" // letras que no son del alfabeto unificado
  | "CATEGORIA" // categoría fuera de la lista
  | "MEDIO_SIN_REGISTRO" // audio o ilustración sin fila en MediaAsset
  | "EJEMPLO_INVALIDO" // ejemplo vacío o mal cargado
  | "EJEMPLO_POR_REVISAR" // ejemplo completo: pasa al flujo de ejemplos palabra por palabra
  | "MARCA_EXTRAIDA" // se movió un «(Esp)» o «(Masculino)» a datos

export type Caso = { tipo: TipoCaso; fichaIds: string[]; detalle: string }

export const TERRITORIO_INICIAL = "wila"
export const FUENTE_INICIAL = {
  id: "fuente-s01",
  codigo: "S01",
  nombre: "Conocimiento propio del hablante Yovany Baicue",
  corto: "Conocimiento propio PIIYAAK - YBC",
  territorioId: TERRITORIO_INICIAL,
}

/** Lista cerrada inicial de categorías gramaticales (la comunidad la ajusta). */
export const CATEGORIAS: { id: string; nombre: string }[] = [
  { id: "sustantivo", nombre: "Sustantivo" },
  { id: "verbo", nombre: "Verbo" },
  { id: "adjetivo", nombre: "Adjetivo" },
  { id: "adverbio", nombre: "Adverbio" },
  { id: "pronombre", nombre: "Pronombre" },
  { id: "numeral", nombre: "Numeral" },
  { id: "preposicion", nombre: "Preposición" },
  { id: "conjuncion", nombre: "Conjunción" },
  { id: "conector", nombre: "Conector" },
  { id: "interjeccion", nombre: "Interjección" },
  { id: "expresion", nombre: "Expresión" },
  { id: "onomatopeya", nombre: "Onomatopeya" },
  { id: "particula", nombre: "Partícula" },
  { id: "sufijo", nombre: "Sufijo" },
]
const CORRECCIONES_CATEGORIA: Record<string, string> = { onamatopeya: "onomatopeya" }

const FRASE_TERRITORIO = /dialecto\s+wila/i

export type Plan = {
  categorias: typeof CATEGORIAS
  temas: { id: string; nombre: string; slug: string; padreId: string | null }[]
  fichas: {
    id: string
    codigo: string
    slug: string
    categoriaId: string | null
    notaCultural: string | null
    prestamoLengua: string | null
    estado: Estado
    creadoEn: Date
  }[]
  fichaTemas: { fichaId: string; temaId: string }[]
  glosas: {
    id: string
    fichaId: string
    texto: string
    textoBusqueda: string
    principal: boolean
    estado: Estado
  }[]
  escrituras: {
    id: string
    codigo: string
    fichaId: string
    forma: string
    formaBusqueda: string
    territorioId: string
    alfabeto: string
    rasgos: Record<string, string> | null
    fuenteId: string
    origen: "FUENTE"
    estado: Estado
    principal: boolean
  }[]
  audios: { id: string; escrituraId: string; mediaAssetId: string; estado: Estado }[]
  ilustraciones: {
    id: string
    fichaId: string
    mediaAssetId: string
    credito: string | null
    generadaIa: boolean
    estado: Estado
  }[]
  casos: Caso[]
}

const pad = (n: number) => String(n).padStart(5, "0")

function estadoDe(status: string): Estado {
  if (status === "PUBLISHED") return "SEGUN_FUENTE"
  if (status === "ARCHIVED") return "RETIRADO"
  return "BORRADOR"
}

/** Clave R2 (o id de /api/media/<id>) a partir de la URL guardada. */
export function urlAClave(url: string, publicBase: string): { key?: string; id?: string } | null {
  const u = url.split("?")[0]!
  const base = publicBase.replace(/\/$/, "")
  if (base && u.startsWith(`${base}/`)) return { key: u.slice(base.length + 1) }
  const m = u.match(/\/api\/media\/([^/]+)$/)
  if (m) return { id: m[1] }
  return null
}

export function planificarMigracion(
  palabras: PalabraOrigen[],
  medios: MediaRef[],
  publicBase: string
): Plan {
  const porClave = new Map(medios.map((m) => [m.objectKey, m]))
  const porId = new Map(medios.map((m) => [m.id, m]))
  const buscaMedio = (url: string) => {
    const r = urlAClave(url, publicBase)
    if (!r) return undefined
    return r.key ? porClave.get(r.key) : porId.get(r.id!)
  }

  const plan: Plan = {
    categorias: CATEGORIAS,
    temas: [],
    fichas: [],
    fichaTemas: [],
    glosas: [],
    escrituras: [],
    audios: [],
    ilustraciones: [],
    casos: [],
  }
  const categoriasValidas = new Set(CATEGORIAS.map((c) => c.id))
  const temas = new Map<string, Plan["temas"][number]>()
  const tema = (nombre: string, padreId: string | null) => {
    const slug = (padreId ? `${padreId.replace(/^tema-/, "")}-` : "") + slugify(nombre)
    const id = `tema-${slug}`
    if (!temas.has(id)) temas.set(id, { id, nombre, slug, padreId })
    return id
  }

  const ordenadas = [...palabras].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id)
  )

  ordenadas.forEach((p, i) => {
    const codigo = `C-${pad(i + 1)}`
    const estado = estadoDe(p.status)

    const es = separaMarcas(p.spanish)
    const ny = separaMarcas(p.nasaYuwe)
    const marcas: Marca[] = [...es.marcas, ...ny.marcas]
    const prestamo = marcas.find((m) => m.tipo === "prestamo")
    const genero = marcas.find((m) => m.tipo === "genero")
    if (marcas.length) {
      plan.casos.push({
        tipo: "MARCA_EXTRAIDA",
        fichaIds: [p.id],
        detalle: `«${p.spanish}» / «${p.nasaYuwe}»: ${marcas
          .map((m) => (m.tipo === "prestamo" ? `préstamo del ${m.lengua}` : m.tipo === "genero" ? `género ${m.valor}` : m.texto))
          .join(", ")}`,
      })
    }

    // Categoría gramatical (lista cerrada; varias separadas por coma → la primera).
    const cruda = (p.category ?? "").split(",")[0]!.trim().toLowerCase()
    const catNorm = claveBusqueda(cruda)
    const cat = CORRECCIONES_CATEGORIA[catNorm] ?? catNorm
    let categoriaId: string | null = null
    if (cat) {
      if (categoriasValidas.has(cat)) categoriaId = cat
      else plan.casos.push({ tipo: "CATEGORIA", fichaIds: [p.id], detalle: `categoría «${p.category}» fuera de la lista` })
    }

    // Contexto cultural → temas o se descarta si es la frase del territorio.
    let notaCultural: string | null = null
    const ctx = (p.culturalContext ?? "").trim()
    if (ctx && !FRASE_TERRITORIO.test(ctx)) {
      const partes = ctx.split(/\s+-\s+/).map((s) => s.trim()).filter(Boolean)
      if (partes.length >= 1 && partes.length <= 3 && partes.every((s) => s.length <= 40)) {
        let padre: string | null = null
        for (const parte of partes) padre = tema(parte, padre)
        plan.fichaTemas.push({ fichaId: p.id, temaId: padre! })
      } else {
        notaCultural = ctx
      }
    }

    const slugBase = slugify(ny.texto || es.texto) || "ficha"
    plan.fichas.push({
      id: p.id,
      codigo,
      slug: `${slugBase}-${codigo.toLowerCase().replace("-", "")}`,
      categoriaId,
      notaCultural,
      prestamoLengua: prestamo?.tipo === "prestamo" ? prestamo.lengua : null,
      estado,
      creadoEn: new Date(p.createdAt),
    })

    plan.glosas.push({
      id: `glosa-${p.id}`,
      fichaId: p.id,
      texto: normalizaForma(es.texto),
      textoBusqueda: claveBusqueda(es.texto),
      principal: true,
      estado,
    })

    const forma = normalizaForma(ny.texto)
    const ajenas = marcasAjenas(forma)
    if (ajenas.length) {
      plan.casos.push({ tipo: "ALFABETO", fichaIds: [p.id], detalle: `«${forma}» tiene marcas que el Nasa Yuwe del proyecto no usa (¿texto dañado o acento?)` })
    }
    const escrituraId = `esc-${p.id}`
    plan.escrituras.push({
      id: escrituraId,
      codigo: `F-${pad(i + 1)}`,
      fichaId: p.id,
      forma,
      formaBusqueda: claveBusqueda(forma),
      territorioId: TERRITORIO_INICIAL,
      alfabeto: ajenas.length ? "por_revisar" : "unificado",
      rasgos: genero?.tipo === "genero" ? { generoHablante: genero.valor } : null,
      fuenteId: FUENTE_INICIAL.id,
      origen: "FUENTE",
      estado,
      principal: true,
    })

    if (p.audioUrl) {
      const m = buscaMedio(p.audioUrl)
      if (m) plan.audios.push({ id: `audio-${p.id}`, escrituraId, mediaAssetId: m.id, estado })
      else plan.casos.push({ tipo: "MEDIO_SIN_REGISTRO", fichaIds: [p.id], detalle: `audio sin registro: ${p.audioUrl}` })
    }
    if (p.illustrationUrl) {
      const m = buscaMedio(p.illustrationUrl)
      if (m) {
        const ia = /ia[-_ ]?claude/i.test(m.filename)
        plan.ilustraciones.push({
          id: `ilus-${p.id}`,
          fichaId: p.id,
          mediaAssetId: m.id,
          credito: ia ? "Ilustración digital con IA (Claude) – PIIYAAK" : null,
          generadaIa: ia,
          estado,
        })
      } else {
        plan.casos.push({ tipo: "MEDIO_SIN_REGISTRO", fichaIds: [p.id], detalle: `ilustración sin registro: ${p.illustrationUrl}` })
      }
    }

    if (p.examples) {
      let lista: unknown = null
      try {
        lista = JSON.parse(p.examples)
      } catch {
        lista = null
      }
      if (Array.isArray(lista)) {
        lista.forEach((ex: { nasaYuwe?: string; spanish?: string }, j) => {
          const lenta = (ex?.nasaYuwe ?? "").trim()
          const esp = (ex?.spanish ?? "").trim()
          if (lenta && esp) {
            // Un ejemplo del modelo nuevo enlaza cada palabra a su ficha
            // (PiezaFrase): eso lo arma una persona, no la migración.
            plan.casos.push({
              tipo: "EJEMPLO_POR_REVISAR",
              fichaIds: [p.id],
              detalle: `${normalizaForma(lenta)} — ${esp} (#${j + 1})`,
            })
          } else if (lenta || esp) {
            plan.casos.push({ tipo: "EJEMPLO_INVALIDO", fichaIds: [p.id], detalle: `ejemplo incompleto: ${JSON.stringify(ex)}` })
          }
        })
      }
    }
  })

  plan.temas = [...temas.values()]

  // Casos de agrupación (solo fichas vigentes, no archivadas).
  const vigentes = plan.escrituras.filter((e) => e.estado !== "RETIRADO")
  const glosaDe = new Map(plan.glosas.map((g) => [g.fichaId, g]))
  const agrupa = <T,>(items: T[], clave: (t: T) => string) => {
    const m = new Map<string, T[]>()
    for (const it of items) {
      const k = clave(it)
      if (!k) continue
      m.set(k, [...(m.get(k) ?? []), it])
    }
    return [...m.values()].filter((g) => g.length > 1)
  }
  for (const grupo of agrupa(vigentes, (e) => e.formaBusqueda)) {
    const glosas = grupo.map((e) => glosaDe.get(e.fichaId)!.textoBusqueda)
    const ids = grupo.map((e) => e.fichaId)
    if (new Set(glosas).size === 1) {
      plan.casos.push({ tipo: "DUPLICADO", fichaIds: ids, detalle: `«${grupo[0]!.forma}» = «${glosaDe.get(ids[0]!)!.texto}» repetida` })
    } else {
      plan.casos.push({
        tipo: "MISMA_ESCRITURA",
        fichaIds: ids,
        detalle: `«${grupo[0]!.forma}»: ${grupo.map((e) => glosaDe.get(e.fichaId)!.texto).join(" / ")}`,
      })
    }
  }
  const vigentesIds = new Set(vigentes.map((e) => e.fichaId))
  const escrituraDe = new Map(plan.escrituras.map((e) => [e.fichaId, e]))
  for (const grupo of agrupa(
    plan.glosas.filter((g) => vigentesIds.has(g.fichaId)),
    (g) => g.textoBusqueda
  )) {
    const formas = grupo.map((g) => escrituraDe.get(g.fichaId)!.formaBusqueda)
    if (new Set(formas).size === 1) continue // ya reportado como DUPLICADO
    plan.casos.push({
      tipo: "MISMO_ESPANOL",
      fichaIds: grupo.map((g) => g.fichaId),
      detalle: `«${grupo[0]!.texto}»: ${grupo.map((g) => escrituraDe.get(g.fichaId)!.forma).join(" / ")}`,
    })
  }

  return plan
}

/** Resumen corto para el panel y el informe. */
export function resumenPlan(plan: Plan) {
  const porTipo: Record<string, number> = {}
  for (const c of plan.casos) porTipo[c.tipo] = (porTipo[c.tipo] ?? 0) + 1
  return {
    fichas: plan.fichas.length,
    glosas: plan.glosas.length,
    escrituras: plan.escrituras.length,
    audios: plan.audios.length,
    ilustraciones: plan.ilustraciones.length,
    temas: plan.temas.length,
    casos: porTipo,
  }
}
