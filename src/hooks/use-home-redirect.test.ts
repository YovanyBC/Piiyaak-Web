import { describe, it, expect } from "vitest"
import { shouldRedirectHome } from "./use-home-redirect"

describe("shouldRedirectHome", () => {
  it("con sesión, al entrar por la portada, manda al diccionario", () => {
    expect(
      shouldRedirectHome({ status: "authenticated", initialPath: "/", alreadyRedirected: false })
    ).toBe(true)
  })

  it("sin sesión no redirige", () => {
    expect(
      shouldRedirectHome({ status: "unauthenticated", initialPath: "/", alreadyRedirected: false })
    ).toBe(false)
  })

  it("mientras carga la sesión no redirige", () => {
    expect(
      shouldRedirectHome({ status: "loading", initialPath: "/", alreadyRedirected: false })
    ).toBe(false)
  })

  it("si ya redirigió en esta pestaña, deja ver la portada (logo / Inicio)", () => {
    expect(
      shouldRedirectHome({ status: "authenticated", initialPath: "/", alreadyRedirected: true })
    ).toBe(false)
  })

  it("si llegó a la portada desde otra página del sitio, no redirige", () => {
    expect(
      shouldRedirectHome({ status: "authenticated", initialPath: "/juegos", alreadyRedirected: false })
    ).toBe(false)
  })
})
