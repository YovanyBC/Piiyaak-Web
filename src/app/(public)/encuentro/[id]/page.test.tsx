import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const sesion = vi.hoisted(() => ({ v: { status: "authenticated", data: { user: { id: "u1" } } } as { status: string; data: unknown } }))
vi.mock("next-auth/react", () => ({ useSession: () => sesion.v, signIn: vi.fn() }))
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "e1" }) }))
vi.mock("@/components/auth-modal", () => ({ AuthModal: () => <p>Modal de correo</p> }))

import { signIn } from "next-auth/react"
import EncuentroPage from "./page"

const fichas = [
  { id: "f1", nasa: "Yat", espanol: "Casa", dibujoUrl: "https://x.co/d.webp", audioUrl: null, contexto: "Donde vive la familia", mio: null },
  { id: "f2", nasa: "Alku", espanol: "Perro", dibujoUrl: null, audioUrl: null, contexto: null, mio: null },
]
let sinSenal = false
const puts: { url: string; cuerpo: Record<string, unknown> }[] = []
beforeEach(() => {
  sesion.v = { status: "authenticated", data: { user: { id: "u1" } } }
  sinSenal = false
  puts.length = 0
  localStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      if (sinSenal) throw new TypeError("sin red")
      puts.push({ url, cuerpo: JSON.parse(String(init.body)) })
      return Response.json({ aporte: null })
    }
    return Response.json({ id: "e1", titulo: "Primer encuentro", territorio: "Wila", lugar: null, abierto: true, fichas })
  }))
})

describe("encuentro en el celular", () => {
  it("se revisa una palabra, se sugiere un cambio y se sigue", async () => {
    render(<EncuentroPage />)
    fireEvent.click(await screen.findByRole("button", { name: "Empezar" }))
    expect((screen.getByRole("button", { name: /Siguiente/ }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getAllByRole("button", { name: "Está bien" })[0]!)
    fireEvent.click(screen.getAllByRole("button", { name: "Cambiar" })[1]!)
    fireEvent.change(screen.getByLabelText(/Cómo se escribe o se dice/), { target: { value: "Ya" } })
    fireEvent.click(screen.getByRole("button", { name: "Poner ẽ" }))
    fireEvent.click(screen.getAllByRole("button", { name: "Cambiar" })[2]!)
    fireEvent.change(screen.getByLabelText(/Cómo sería en español/), { target: { value: "Vivienda" } })
    fireEvent.click(screen.getByRole("button", { name: "Comentar el dibujo" }))
    fireEvent.change(screen.getByLabelText("Comentario sobre el dibujo"), { target: { value: "Muy bonito" } })
    fireEvent.change(screen.getByLabelText(/Qué sabe de esta palabra/), { target: { value: "Se hace en minga" } })
    fireEvent.click(screen.getByRole("button", { name: /Siguiente/ }))
    await waitFor(() => expect(puts).toHaveLength(1))
    expect(puts[0]).toMatchObject({
      url: "/api/encuentros/e1/fichas/f1",
      cuerpo: { dibujo: "BIEN", nasa: "CAMBIAR", formaSugerida: "Yaẽ", espanol: "CAMBIAR", espanolSugerido: "Vivienda", comentarioDibujo: "Muy bonito", contexto: "Se hace en minga" },
    })
    expect(await screen.findByText("Alku")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /Omitir/ }))
    expect(await screen.findByText("¡Gracias por su palabra!")).toBeTruthy()
    await waitFor(() => expect(puts[1]?.cuerpo.omitida).toBe(true))
    // La omitida se puede retomar.
    fireEvent.click(screen.getByRole("button", { name: "Alku" }))
    expect(screen.getByText("Perro")).toBeTruthy()
  })

  it("sin señal queda en el celular y se envía cuando vuelve", async () => {
    sinSenal = true
    render(<EncuentroPage />)
    fireEvent.click(await screen.findByRole("button", { name: "Empezar" }))
    fireEvent.click(screen.getAllByRole("button", { name: "Está bien" })[1]!)
    fireEvent.click(screen.getByRole("button", { name: /Siguiente/ }))
    expect(await screen.findByText(/Guardado en el celular/)).toBeTruthy()
    sinSenal = false
    fireEvent(window, new Event("online"))
    await waitFor(() => expect(puts).toHaveLength(1))
    await waitFor(() => expect(screen.queryByText(/Guardado en el celular/)).toBeNull())
  })

  it("sin sesión pide entrar y vuelve al mismo encuentro", async () => {
    sesion.v = { status: "unauthenticated", data: null }
    render(<EncuentroPage />)
    fireEvent.click(screen.getByRole("button", { name: "Entrar con Google" }))
    expect(signIn).toHaveBeenCalledWith("google", { callbackUrl: window.location.href })
    fireEvent.click(screen.getByRole("button", { name: "Entrar con correo" }))
    expect(screen.getByText("Modal de correo")).toBeTruthy()
  })
})
