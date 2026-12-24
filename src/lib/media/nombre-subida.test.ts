import { describe, expect, it } from "vitest"
import { nombreSeguro } from "./nombre-subida"

describe("nombreSeguro", () => {
  it("quita apóstrofos, tildes y paréntesis", () => {
    expect(nombreSeguro("Yu'.mp3")).toBe("Yu.mp3")
    expect(nombreSeguro("Pu'çxh.MP3")).toBe("Pu_cxh.mp3")
    expect(nombreSeguro("Uh (águila).ogg")).toBe("Uh_aguila.ogg")
    expect(nombreSeguro("Ẽe.wav")).toBe("Ee.wav")
  })
  it("nunca queda vacío", () => {
    expect(nombreSeguro("'''.mp3")).toBe("archivo.mp3")
  })
})
