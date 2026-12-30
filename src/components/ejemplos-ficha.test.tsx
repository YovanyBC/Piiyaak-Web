import { describe, expect, it } from "vitest"
import { explicarPieza } from "./ejemplos-ficha"

describe("explicarPieza", () => {
  it("dice de qué está hecha la palabra", () => {
    expect(
      explicarPieza({
        texto: "Yata'",
        fichaId: "casa",
        segmentos: [
          { texto: "Yat", tipo: "raiz", fichaId: "casa", nombre: "Casa" },
          { texto: "a'", tipo: "morfema", morfemaId: "m", significado: "es / está" },
        ],
      })
    ).toBe("Yat (casa) + -a' (es / está)")
  })
  it("marca lo que no se identificó y nada si no hay piezas", () => {
    expect(explicarPieza({ texto: "zz", fichaId: null, segmentos: [{ texto: "zz", tipo: "desconocido" }] })).toBe("zz (sin identificar)")
    expect(explicarPieza({ texto: "Yat", fichaId: "casa", segmentos: null })).toBeNull()
    expect(explicarPieza({ texto: "Piiyaç", fichaId: "a", segmentos: [{ texto: "Piiy", tipo: "raiz" }, { texto: "a", tipo: "union" }, { texto: "ç", tipo: "morfema" }] })).toBe(
      "Piiy + a (vocal de unión) + -ç"
    )
  })
})
