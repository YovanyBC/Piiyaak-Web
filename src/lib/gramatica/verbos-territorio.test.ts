import { describe, expect, it, vi } from "vitest"
import { leerHojaVerbos, revisarVerbos } from "./verbos-territorio"

vi.mock("@/lib/db", () => ({ db: {}, prisma: {} }))

const ficha = (id: string, es: string, formas: [string, string][], categoriaId = "verbo") => ({
  id,
  codigo: `C-${id}`,
  claseVerbo: null,
  vocalImperfectivo: null,
  categoriaId,
  glosas: [{ texto: es, principal: true }],
  escrituras: formas.map(([territorioId, forma], i) => ({ id: `${id}${i}`, forma, territorioId, rasgos: null })),
})
const db = {
  ficha: {
    findMany: async () => [
      ficha("1", "Aprender", [["toribio", "Piiyya"]]),
      ficha("2", "Dormir", [["wila", "Deh"]]),
      ficha("3", "Entregar", [["wila", "Ũs"]]),
      ficha("4", "Estar acostado, estar", [["wila", "Ũs"]]),
      ficha("5", "Mirar", [["wila", "Theg"]]),
      ficha("6", "Cortar", [["wila", "Spe't"]]),
      ficha("7", "Cortar", [["wila", "Waka"]]),
      ficha("8", "Águila", [["wila", "Uh"]], "sustantivo"),
    ],
  },
} as never

describe("importar verbos", () => {
  it("lee hojas con coma, punto y coma o copiadas de Excel", () => {
    expect(leerHojaVerbos("español,raíz,vocal,clase\n\"Comer, comida\",Ũ',wẽ,acción")).toEqual([{ espanol: "Comer, comida", raiz: "Ũ'", datos: { clase: "ACCION", vocal: "wẽ" }, nota: null }])
    expect(leerHojaVerbos("Español\tRaíz\tVocal propia\tClase\nEstar\tU'p\tu\tDescriptivo")[0]!.datos).toEqual({ clase: "DESCRIPTIVO", vocal: "u" })
    expect(() => leerHojaVerbos("raiz\nDeh")).toThrow(/español/)
    expect(() => leerHojaVerbos("español;raíz;vocal\nDormir;Deh;zz")).toThrow(/Fila 2/)
  })
  it("dice qué pasaría con cada uno, sin confundir homónimos ni territorios", async () => {
    const r = await revisarVerbos(db, "wila", leerHojaVerbos("español;raíz;vocal\nAprender;Piiy;a\nDormir;Deh;e\nEstar acostado, estar;Ũs;u\nMirar;Thẽg;u\nCortar;Spe'th;e\nVolar;Xx;a\nSembrar;Uh;a"))
    expect(r.map((x) => [x.raiz, x.situacion, x.candidatas.map((c) => c.fichaId).join()])).toEqual([
      ["Piiy", "falta-territorio", "1"],
      ["Deh", "lista", "2"],
      ["Ũs", "lista", "4"],
      ["Thẽg", "otra-forma", "5"],
      ["Spe'th", "varias", "6,7"],
      ["Xx", "sin-ficha", ""],
      ["Uh", "sin-ficha", ""],
    ])
  })
})
