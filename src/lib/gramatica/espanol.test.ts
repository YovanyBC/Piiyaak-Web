import { describe, expect, it } from "vitest"
import { conjugarEspanol, traducir } from "./espanol"

const t = (es: string, g: string, p: "1s" | "2s" | "3s" | "1p" | "2p" | "3p" | null = null, c: "ACCION" | "DESCRIPTIVO" = "ACCION") => traducir(es, g, c, p)

describe("traducir conjugaciones", () => {
  it("la invitación", () => {
    expect(t("Aprender", "invitacion")).toBe("aprendamos, vamos a aprender")
    expect(t("Dormir", "invitacion")).toBe("durmamos, vamos a dormir")
    expect(t("Pensar, recordar, reflexionar", "invitacion")).toBe("pensemos, vamos a pensar")
    expect(t("Jugar", "invitacion")).toBe("juguemos, vamos a jugar")
    expect(t("Reír", "invitacion")).toBe("riamos, vamos a reír")
    expect(t("Agarrar", "invitacion")).toBe("agarremos, vamos a agarrar")
    expect(t("Apoyarse", "invitacion")).toBe("apoyémonos, vamos a apoyarnos")
    expect(t("Comer, comida", "invitacion")).toBe("comamos, vamos a comer")
  })
  it("las que confirmó el equipo", () => {
    expect(t("Dormir", "presente", "1s")).toBe("duermo")
    expect(t("Dormir", "cumplida", "1s")).toBe("acabo de dormir")
    expect(t("Dormir", "querer", "3s")).toBe("quiere dormir")
    expect(t("Dormir", "lejano", "3s")).toBe("durmió")
    expect(t("Estar (sentado)", "pasado", "1s", "DESCRIPTIVO")).toBe("estuve")
    expect(t("Estar", "costumbre", "3s", "DESCRIPTIVO")).toBe("estaba")
    expect(t("Tener", "pasado", "1s", "DESCRIPTIVO")).toBe("tuve")
  })
  it("lo que se ve, lo que no se vio y -ando", () => {
    expect(t("Morirse", "noVisto", "3s")).toBe("se estaba muriendo")
    expect(t("Aprender", "noVisto", "3s")).toBe("estaba aprendiendo")
    expect(["Dormir", "Leer", "Pedir", "Ir", "Construir", "Apoyarse", "Perseguir"].map((x) => t(x, "gerundio"))).toEqual(["durmiendo", "leyendo", "pidiendo", "yendo", "construyendo", "apoyándose", "persiguiendo"])
    expect(t("Saber", "deber", "1s", "DESCRIPTIVO")).toBe("debo saber")
  })
  it("otros cambios del español", () => {
    expect(conjugarEspanol("Recoger")?.presente[0]).toBe("recojo")
    expect(conjugarEspanol("Recoger")?.nosotros).toBe("recojamos")
    expect(conjugarEspanol("Perseguir")?.presente[0]).toBe("persigo")
    expect(conjugarEspanol("Conocer")?.nosotros).toBe("conozcamos")
    expect(conjugarEspanol("Buscar")?.preterito[0]).toBe("busqué")
    expect(conjugarEspanol("Pegar")?.nosotros).toBe("peguemos")
    expect(conjugarEspanol("Pedir")?.preterito[2]).toBe("pidió")
    expect(conjugarEspanol("Leer")?.preterito).toEqual(["leí", "leíste", "leyó", "leímos", "leyeron", "leyeron"])
    expect(conjugarEspanol("Construir")?.presente).toEqual(["construyo", "construyes", "construye", "construimos", "construyen", "construyen"])
    expect(conjugarEspanol("Construir")?.preterito).toEqual(["construí", "construiste", "construyó", "construimos", "construyeron", "construyeron"])
    expect(conjugarEspanol("Casa")).toBeNull()
    expect(conjugarEspanol("Mujer")).not.toBeUndefined()
  })
})
