import { describe, expect, it } from "vitest"
import { agruparHomofonos, claveHomofono } from "./homofonos"

const p = (id: string, nasaYuwe: string, spanish: string) => ({ id, nasaYuwe, spanish, audioUrl: null })

describe("homófonos", () => {
  it("la clave ignora apóstrofo, nasal y vocales largas", () => {
    expect(claveHomofono("A'te")).toBe("ate")
    expect(claveHomofono("Ate")).toBe("ate")
    expect(claveHomofono("Ũ'")).toBe("u")
    expect(claveHomofono("Kuusi")).toBe(claveHomofono("Kusi"))
  })
  it("agrupa formas parecidas con significados distintos", () => {
    const g = agruparHomofonos([p("1", "A'te", "Luna"), p("2", "Ate", "Limpio"), p("3", "Yat", "Casa")])
    expect(g).toHaveLength(1)
    expect(g[0].palabras.map((x) => x.spanish).sort()).toEqual(["Limpio", "Luna"])
    expect(g[0].igual).toBe(false)
  })
  it("no agrupa la misma palabra repetida con el mismo significado", () => {
    expect(agruparHomofonos([p("1", "Yat", "Casa"), p("2", "Yat", "casa")])).toEqual([])
  })
  it("marca cuando se escriben igual", () => {
    const g = agruparHomofonos([p("1", "Uh", "Águila"), p("2", "Uh", "Sembrar")])
    expect(g[0].igual).toBe(true)
  })
})
