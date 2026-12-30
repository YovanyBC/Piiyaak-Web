import { vi, describe, it, expect, beforeEach, afterEach } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

vi.mock("next-auth/react", () => ({ useSession: vi.fn() }))
vi.mock("next/navigation", () => ({ useSearchParams: vi.fn(() => new URLSearchParams()) }))
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }))
vi.mock("@/components/revision/revision-sin-sesion", () => ({ RevisionSinSesion: () => <p>Inicia sesión</p> }))

import { useSession } from "next-auth/react"
import Page from "./page"

const item = {
  id: "e1",
  lenta: "Yat a' wula a'",
  rapida: "Yata' wula'",
  es: "La casa es grande",
  territorio: "Kwẽe Zi'j",
  etiqueta: "Propuesta PIIYAAK (sin validar)",
  estado: "SEGUN_FUENTE",
  adaptado: null,
  piezas: [
    { texto: "Yata'", fichaId: "casa", segmentos: [{ texto: "Yat", tipo: "raiz", fichaId: "casa", nombre: "Casa" }, { texto: "a'", tipo: "morfema", significado: "tema" }] },
    { texto: "wula'", fichaId: "grande", segmentos: null },
  ],
  revision: {
    puedeVotar: true,
    sugerencias: [
      { id: "s1", campo: "validar", valor: { lenta: "", rapida: null, es: "" }, comentario: null, esMia: false, miVoto: null, aFavor: 1, emitidos: 1, faltanVotos: 2, comentarios: ["revisar tilde"] },
      { id: "s2", campo: "ejemplo", valor: { lenta: "Yat a' wala a'", rapida: null, es: "Casa grande" }, comentario: "otra forma", esMia: false, miVoto: null, aFavor: 0, emitidos: 0, faltanVotos: 3, comentarios: [] },
    ],
  },
}

describe("/revision/ejemplos", () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ ejemplos: [item] }) })
    vi.stubGlobal("fetch", fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it("sin sesión pide iniciarla", () => {
    vi.mocked(useSession).mockReturnValue({ status: "unauthenticated", data: null } as never)
    render(<Page />)
    expect(screen.getByText("Inicia sesión")).toBeTruthy()
  })

  it("muestra el ejemplo, sus piezas y deja votar y sugerir", async () => {
    vi.mocked(useSession).mockReturnValue({ status: "authenticated", data: { user: { id: "u" } } } as never)
    render(<Page />)
    await waitFor(() => expect(screen.getByText(/Palabra por palabra: Yat a' wula a'/)).toBeTruthy())
    const u = userEvent.setup()
    await u.click(screen.getByRole("button", { name: "Yata'" }))
    expect(screen.getByText(/Yat \(casa\) \+ -a' \(tema\)/)).toBeTruthy()
    expect(screen.getByText(/revisar tilde/)).toBeTruthy()
    await u.click(screen.getByRole("button", { name: /Está bien/ }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/revision/ejemplos/e1", expect.objectContaining({ method: "POST" })))
    await u.click(screen.getByRole("button", { name: /Sugerir un cambio/ }))
    await u.click(screen.getByRole("button", { name: "Enviar sugerencia" }))
    await u.click(screen.getByRole("button", { name: /Pedir cambios/ }))
    await u.click(screen.getByRole("button", { name: "Validados" }))
    await u.click(screen.getByRole("button", { name: "Apoyar este cambio" }))
    expect(fetchMock.mock.calls.length).toBeGreaterThan(3)
  })
})
