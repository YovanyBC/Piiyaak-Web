import { describe, expect, it } from "vitest"
import preparados from "../../../prisma/data/gramatica/verbos_reglas_wila.json"
import prueba from "./__fixtures__/prueba_reglas.json"
import { conjugar } from "./conjugaciones"
import { conjugarVerbo, GRUPOS_TIEMPO, ordenDe, TIEMPOS_VERBO, type DatosVerbo, type TiempoVerbo } from "./conjugador"
import { leerCambios, PERFIL_KWEE_ZIJ, resolverPerfil } from "./perfiles"
import { clavePieza, morfemaDe, nombrePieza, piezasDelPerfil, type MorfemaBreve } from "./piezas-verbo"
import { leerDatosVerbo } from "./verbos-datos"

const lista = preparados as unknown as { espanol: string; raiz: string; datos: DatosVerbo }[]
const f = (raiz: string, t: TiempoVerbo, p: string | null = null, d: Partial<DatosVerbo> = {}) => {
  const v = lista.find((x) => x.raiz === raiz)
  return conjugarVerbo(raiz, { ...(v?.datos ?? { clase: "ACCION" }), ...d }).formas.find((x) => x.tiempo === t && x.persona === p)?.formas.join(" / ")
}

describe("hoja «Prueba de reglas» (2-1-2027)", () => {
  for (const v of prueba as { raiz: string; vocal: string | null; clase: "ACCION"; formas: Record<string, string> }[])
    it(`arma ${v.raiz} igual que el equipo`, () => {
      const r = conjugarVerbo(v.raiz, { clase: v.clase, vocal: v.vocal })
      const sale = Object.fromEntries(r.formas.filter((x) => !["a", "gerundio", "noQuerer", "noReciente", "noLejano"].includes(x.tiempo) && !x.tiempo.startsWith("pregunta") && !(x.tiempo === "proceso" && x.persona === "3s")).map((x) => (x.tiempo === "noVisto" ? { ...x, tiempo: "proceso" as const } : x)).map((x) => [x.persona && !["invitacion", "prohibicion", "agente"].includes(x.tiempo) ? `${x.tiempo}.${x.persona}` : x.tiempo, x.formas.join(" / ")]))
      expect(sale).toEqual(v.formas)
    })
})

describe("correcciones del equipo", () => {
  it("U'j con «we», Yuh → Yuweek, Peen con «a»", () => {
    expect(f("U'j", "presente", "1s")).toBe("U'jwe'th")
    expect(f("Yuh", "invitacion")).toBe("Yuweek")
    expect(f("Peen", "invitacion")).toBe("Peenaak")
  })
  it("no salen tres vocales iguales: Kaahwẽeth, Kaahnas, Jii'w", () => {
    expect(f("Kaah", "querer", "1s")).toBe("Kaahwẽeth")
    expect(f("Kaah", "agente")).toBe("Kaahnas")
    expect(f("Jii", "presente", "2p")).toBe("Jiiw / Jii'w")
    for (const v of lista) for (const x of conjugarVerbo(v.raiz, v.datos).formas) for (const y of x.formas) expect(y).not.toMatch(/([aeiou])\1\1/i)
  })
  it("los oficios: Aahnas, Ehe'nas, Pweese'jnas, Uunas", () => {
    expect(["Ah", "Ehe'", "Pweese'j", "Uu"].map((r) => f(r, "agente"))).toEqual(["Aahnas", "Ehe'nas", "Pweese'jnas", "Uunas"])
  })
  it("lo que falta confirmar de Morir no se publica", () => {
    expect(f("Uu", "invitacion")).toBeUndefined()
    expect(f("Uu", "negacion", "1s")).toBe("Uumeeth")
  })
  it("-ça' si se está viendo, -çk si no se vio", () => {
    expect([f("Uu", "proceso", "3s"), f("Uu", "noVisto", "3s")]).toEqual(["Uuça'", "Uuçk"])
    expect([f("Piiy", "proceso", "3s"), f("Piiy", "noVisto", "3s")]).toEqual(["Piiyaaça'", "Piiyaaçk"])
  })
  it("-n: Piiyn, Uun, Dehn; Jiin es «debe saber»", () => {
    expect(["Piiy", "Uu", "Deh"].map((r) => f(r, "gerundio"))).toEqual(["Piiyn", "Uun", "Dehn"])
    expect(f("Jii", "gerundio")).toBeUndefined()
    expect([f("Jii", "deber", "3s"), f("Jii", "deber", "1s"), f("Piiy", "deber", "3s")]).toEqual(["Jiin", "Jiini'thk", undefined])
  })
  it("Fxi' y Fxi'j salen las dos, y Fxi'nas sigue de primera", () => {
    expect(f("Fxi'", "invitacion")).toBe("Fxi'aak / Fxi'jaak")
    expect(f("Fxi'", "presente", "1s")).toBe("Fxi'a'th / Fxi'ja'th")
    expect(f("Fxi'", "cumplida", "1s")).toBe("Fxi'th / Fxi'jth")
    expect(f("Fxi'", "agente")).toBe("Fxi'nas / Fxi'jnas")
  })
  it("Dar se dice con Ũsu's y con Ũs; la otra raíz puede llevar su propia vocal", () => {
    expect(f("Ũsu's", "presente", "1s")).toBe("Ũsu'su'th / Ũsu'th")
    expect(f("Ũsu's", "cumplida", "1s")).toBe("Ũsu'sth / Ũsth")
    expect(f("Ũsu's", "presente", "1s", { otraVocal: "e" })).toBe("Ũsu'su'th / Ũse'th")
    expect(f("Dukh", "invitacion")).toBe("Dukheek")
  })
  it("no querer: Deewẽemeeth, Piiywẽemeeth, U'jwẽemeeth, Ji'puwẽemeeth, U'pwẽemeeth", () => {
    expect(["Deh", "Piiy", "U'j", "Ji'p", "U'p"].map((r) => f(r, "noQuerer", "1s"))).toEqual(["Deewẽemeeth", "Piiywẽemeeth", "U'jwẽemeeth", "Ji'puwẽemeeth", "U'pwẽemeeth"])
    expect(f("Deh", "noQuerer", "3s")).toBe("Deewẽeme'")
  })
  it("no en el pasado: Dehmeetxi'th, Dehmeeku'th", () => {
    expect([f("Deh", "noReciente", "1s"), f("Deh", "noLejano", "1s")]).toEqual(["Dehmeetxi'th", "Dehmeeku'th"])
  })
  it("preguntas confirmadas; él y ellos quedan sin armar", () => {
    expect([f("Deh", "preguntaQuerer", "2s"), f("Deh", "preguntaQuerer", "1s")]).toEqual(["Deewẽepa'g", "Deewẽepa'thk"])
    expect([f("Deh", "preguntaCumplida", "1s"), f("Piiy", "preguntaCumplida", "2p")]).toEqual(["Dehpa'thk", "Piiypa'w"])
    expect([f("Psxa'd", "preguntaCumplida", "1p"), f("Psxa'd", "preguntaPresente", "1p")]).toEqual(["Psxa'dpankha'w", "Psxa'dupankha'w"])
    expect(f("Wẽe", "preguntaPresente", "2s")).toBe("Wẽepa'g")
    expect(f("Deh", "preguntaCumplida", "3s")).toBeUndefined()
  })
  it("todos los tiempos están en un grupo, una sola vez", () => {
    expect(GRUPOS_TIEMPO.flatMap((g) => g.tiempos).sort()).toEqual(Object.keys(TIEMPOS_VERBO).sort())
  })
  it("Respirar va sin saltillo; Pintar y Dibujar, con la raíz de Kwẽe Zi'j", () => {
    expect([f("Ũuse'", "invitacion"), f("Ũuse'", "presente", "1s")]).toEqual(["Ũuseek", "Ũuse'th"])
    expect([f("Kbiite'j", "agente"), f("Kbiite'j", "invitacion")]).toEqual(["Kbiite'jnas", "Kbiite'jeek"])
    expect(f("Kpeedu'j", "invitacion")).toBe("Kpeedu'juuk")
  })
  it("A + verbo: Kbiite'jya', Pweese'jya', Dehya', Piiyya'", () => {
    expect(["Kbiite'j", "Pweese'j", "Deh", "Piiy"].map((r) => f(r, "a"))).toEqual(["Kbiite'jya'", "Pweese'jya'", "Dehya'", "Piiyya'"])
  })
  it("órdenes", () => {
    expect(ordenDe("Piiy")).toEqual(["mpiiy", "biiy"])
    expect(ordenDe("Theth")).toEqual(["mtheth"])
    expect(ordenDe("Psxa'd")).toEqual(["mapsxa'd"])
  })
  it("sin vocal propia no inventa los tiempos que la necesitan", () => {
    const r = conjugarVerbo("Kaç", { clase: "ACCION" })
    expect(r.formas.some((x) => x.tiempo === "presente" || x.tiempo === "invitacion")).toBe(false)
    expect(r.avisos.join()).toMatch(/vocal propia/)
  })
})

describe("piezas", () => {
  it("las piezas suman la palabra", () => {
    for (const v of lista)
      for (const x of conjugarVerbo(v.raiz, v.datos).formas) if (!x.excepcion) expect(x.piezas.map((p) => p.texto).join("")).toBe(x.formas[0]!.toLocaleLowerCase("es"))
  })
  it("Piiya'ku'th = piiy + a + ' + ku' + th, y cada una dice qué es", () => {
    const x = conjugarVerbo("Piiy", { clase: "ACCION", vocal: "a" }).formas.find((y) => y.tiempo === "costumbre" && y.persona === "1s")!
    expect(x.piezas.map((p) => `${p.texto}=${nombrePieza(p)}`)).toEqual(["piiy=raíz", "a=vocal propia del verbo", "'=lo hace, en curso", "ku'=antes (ayer o hace tiempo)", "th=yo"])
  })
  it("enlaza con el sufijo del mismo territorio, nunca con el de otro", () => {
    const m = (id: string, forma: string, rasgo: string, territorioId: string | null, formaCorta: string | null = null): MorfemaBreve => ({ id, forma, formaCorta, grupo: "persona", rasgo, territorioId, fichaId: null })
    const todos = [m("t", "th", "1S.ASER", "tierradentro"), m("g", "thu", "1S.ASER", null, "th"), m("s", "th", "1S.SUS", null)]
    expect(morfemaDe({ clave: "persona", persona: "1s", texto: "th" }, todos, "wila")?.id).toBe("g")
    expect(morfemaDe({ clave: "persona", persona: "2s", texto: "g" }, todos, "wila")).toBeNull()
  })
  it("el perfil da cada terminación una vez", () => {
    const k = piezasDelPerfil(PERFIL_KWEE_ZIJ).map(clavePieza)
    expect(new Set(k).size).toBe(k.length)
    expect(k).toContain("pasado||ku'")
  })
})

describe("perfiles por territorio", () => {
  it("una plantilla hereda y solo cambia lo suyo", () => {
    const r = resolverPerfil("tierradentro", { tierradentro: { estado: "PLANTILLA", heredaDe: "wila", cambios: { agente: "sa" } } })!
    expect(r.estado).toBe("PLANTILLA")
    expect(r.propios).toEqual(["agente"])
    expect(conjugarVerbo("Ku'j", { clase: "ACCION", vocal: "u" }, r.perfil).formas.find((x) => x.tiempo === "agente")!.formas).toEqual(["Ku'jsa"])
    expect(r.perfil.personas).toEqual(PERFIL_KWEE_ZIJ.personas)
    expect(resolverPerfil("caldono")).toBeNull()
  })
  it("revisa lo que llega del panel", () => {
    expect(() => leerCambios({ personas: ["th"] })).toThrow(/seis/)
    expect(() => leerCambios({ agente: "" })).toThrow(/vacía/)
    expect(leerCambios({ agente: "-NAS", otra: 1 })).toEqual({ agente: "nas" })
  })
  it("revisa los datos de un verbo", () => {
    expect(() => leerDatosVerbo({ clase: "ACCION", vocal: "xyz" })).toThrow(/vocal/)
    expect(leerDatosVerbo({ clase: "nada" })).toBeNull()
    expect(() => leerDatosVerbo({ clase: "ACCION", excepciones: { "otro.1s": "x" } })).toThrow(/tiempo/)
    for (const v of lista) expect(leerDatosVerbo(v.datos)).toEqual(v.datos)
  })
})

it("conjugar traduce y toma la raíz de la ficha", () => {
  const g = conjugar({ forma: "Piiyya", claseVerbo: null, vocalImperfectivo: null, spanish: "Aprender", verbo: { clase: "ACCION", raiz: "Piiy", vocal: "a" } })
  expect(g.find((x) => x.id === "invitacion")!.formas[0]).toMatchObject({ forma: "Piiyaak", significado: "aprendamos, vamos a aprender" })
  expect(g.find((x) => x.id === "futuro")!.formas[0]).toMatchObject({ forma: "Piiya'n", significado: "aprenderé" })
  expect(g.find((x) => x.id === "agente")!.formas[0]).toMatchObject({ forma: "Piiynas", significado: "el que aprende" })
})
