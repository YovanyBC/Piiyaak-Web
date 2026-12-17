import { describe, it, expect } from "vitest"
import { nombresVisibles, reglaNasales, validarIdentidad } from "./territorios"

describe("nombre visible de un territorio", () => {
  it("con nombre en Nasa Yuwe: «Kwẽe Zi'j (Resguardo Indígena de Huila)»", () => {
    expect(nombresVisibles({ corto: "Wila" }, { nombreNasa: "Kwẽe Zi'j", nombreOficial: "Resguardo Indígena de Huila" })).toEqual({
      nombre: "Kwẽe Zi'j (Resguardo Indígena de Huila)",
      corto: "Kwẽe Zi'j",
    })
  })
  it("sin nombre en Nasa Yuwe: «Toribío (Cauca)»", () => {
    expect(nombresVisibles({ corto: "Toribío" }, { departamento: "Cauca" })).toEqual({ nombre: "Toribío (Cauca)", corto: "Toribío" })
    expect(nombresVisibles({ corto: "Llano Buco" }, { departamento: "Huila" }).nombre).toBe("Llano Buco (Huila)")
  })
  it("sin datos queda el nombre corto", () => {
    expect(nombresVisibles({ corto: "Natalá" }, {})).toEqual({ nombre: "Natalá", corto: "Natalá" })
  })
})

describe("validarIdentidad", () => {
  it("acepta otros nombres separados por punto y coma y limpia vacíos", () => {
    expect(validarIdentidad({ otrosNombres: "Wila; Resguardo de Huila;  ; Mesa de Caloto", nombreNasa: "  " })).toMatchObject({
      otrosNombres: ["Wila", "Resguardo de Huila", "Mesa de Caloto"],
      nombreNasa: null,
    })
  })
})

describe("reglaNasales", () => {
  it("Wila escribe las nasales con tilde; los demás con diéresis", () => {
    expect(reglaNasales("wila").marca).toBe("tilde")
    expect(reglaNasales("toribio").marca).toBe("diéresis")
  })
})
