import { describe, it, expect } from "vitest"
import { alfabetoDe, temaId, temasDelArbol, validarAjustes } from "./clasificacion"

const arbol = [{ nombre: "Animales", hijos: ["Aves", "Mamíferos salvajes"] }, { nombre: "Colores" }]

describe("árbol de temas", () => {
  it("crea temas principales y subtemas con ids estables", () => {
    expect(temasDelArbol(arbol)).toEqual([
      { id: "tema-animales", nombre: "Animales", slug: "animales", padreId: null },
      { id: "tema-animales--aves", nombre: "Aves", slug: "animales--aves", padreId: "tema-animales" },
      { id: "tema-animales--mamiferos-salvajes", nombre: "Mamíferos salvajes", slug: "animales--mamiferos-salvajes", padreId: "tema-animales" },
      { id: "tema-colores", nombre: "Colores", slug: "colores", padreId: null },
    ])
    expect(temaId(["Animales", "Aves"])).toBe("tema-animales--aves")
  })
})

describe("validarAjustes", () => {
  const fichas = [{ id: "a" }, { id: "b" }]
  it("acepta ajustes coherentes", () => {
    const v = validarAjustes(
      {
        categoriasNuevas: [{ id: "interrogativo", nombre: "Interrogativo" }],
        categorias: [{ fichaId: "a", categoriaId: "interrogativo" }],
        temas: { arbol, asignaciones: [{ fichaId: "a", ruta: ["Animales", "Aves"] }, { fichaId: "b", ruta: ["Colores"] }] },
        retirar: [{ fichaId: "b", conservarId: "a", motivo: "duplicado exacto" }],
      },
      fichas,
      ["sustantivo"]
    )
    expect(v.errores).toEqual([])
    expect(v.resumen).toMatchObject({ categoriasNuevas: 1, categorias: 1, temas: 4, asignacionesTema: 2, retirar: 1 })
  })
  it("rechaza retirar sin motivo, categorías y temas desconocidos y fichas inexistentes", () => {
    const v = validarAjustes(
      {
        categorias: [{ fichaId: "a", categoriaId: "inventada" }],
        temas: { arbol, asignaciones: [{ fichaId: "zz", ruta: ["Plantas"] }] },
        retirar: [{ fichaId: "a", conservarId: "a", motivo: " " }],
      },
      fichas,
      ["sustantivo"]
    )
    expect(v.errores).toEqual([
      "categoría desconocida «inventada»",
      "tema: ficha inexistente zz",
      "tema fuera del árbol: Plantas",
      "retirar a: falta el motivo",
      "retirar a: no puede conservarse a sí misma",
    ])
  })
})

describe("alfabetoDe", () => {
  it("en Wila la nasal va con tilde; la diéresis (otros territorios) se revisa", () => {
    expect(alfabetoDe("Kũ'", "wila")).toBe("unificado")
    expect(alfabetoDe("Üus", "wila")).toBe("por_revisar")
    expect(alfabetoDe("Üus", "toribio")).toBe("unificado")
    expect(alfabetoDe("Å©u", "toribio")).toBe("por_revisar")
  })
})
