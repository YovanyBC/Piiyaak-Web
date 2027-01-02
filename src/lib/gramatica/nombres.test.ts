import { describe, expect, it } from "vitest"
import { formasDeNombre, partirLugar } from "./nombres"

const f = (forma: string, spanish: string, categoria: string, esLugar = false) => formasDeNombre({ forma, spanish, categoria, esLugar }).map((x) => `${x.forma} — ${x.significado}`)

describe("sufijos de nombre en Kwẽe Zi'j", () => {
  it("con: Alkunxak, Yafxnxak; Jinanxak la dijo el equipo", () => {
    expect(f("Alku", "Perro, perra", "sustantivo")).toEqual(["Alkunxak — con perro"])
    expect(f("Yafx", "Ojo", "sustantivo")).toEqual(["Yafxnxak — con ojo"])
    expect(f("Jiba", "Caballo, yegua", "sustantivo")).toEqual(["Jinanxak — con caballo"])
  })
  it("en y desde, solo con los lugares", () => {
    expect(f("Yat", "Casa", "sustantivo", true)).toEqual(["Yatt — en casa", "Yatuh — desde casa", "Yatnxak — con casa"])
  })
  it("de Tasxt sale Tasxuh, y cada una se parte en base y sufijo", () => {
    expect(f("Tasxt", "Abajo de", "adverbio")).toEqual(["Tasxuh — desde abajo"])
    expect(partirLugar({ forma: "Tasxt", categoria: "adverbio" })?.map((p) => p.texto)).toEqual(["tasx", "t"])
    expect(partirLugar({ forma: "E'suh", categoria: "adverbio" })?.map((p) => p.texto)).toEqual(["e's", "uh"])
  })
  it("lo que la regla no cubre no se arma", () => {
    expect(f("Ayt", "Aquí en", "adverbio")).toEqual([])
    expect(f("Pukat", "Al lado", "adverbio")).toEqual([])
    expect(f("Piiy yat", "Escuela", "sustantivo", true)).toEqual([])
    expect(partirLugar({ forma: "Jxu'", categoria: "adverbio" })).toBeNull()
  })
})
