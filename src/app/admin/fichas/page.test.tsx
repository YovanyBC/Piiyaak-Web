import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import FichasAdminPage from "./page"

const forma = (id: string, f: string, principal = false) => [{ id, forma: f, audio: false, principal }]
const filas = [
  { id: "a", codigo: "C-1", spanish: "Acariciar", otras: [], categoria: "verbo", formas: { toribio: forma("1", "Da'kxya", true), tierradentro: forma("2", "Da'kh") } },
  { id: "b", codigo: "C-2", spanish: "Arroz", otras: [], categoria: null, formas: { toribio: forma("3", "Ukweskutx", true) } },
  { id: "c", codigo: "C-3", spanish: "Casa", otras: [], categoria: "sustantivo", formas: { wila: forma("4", "Yat", true) } },
]
const terrs = [
  { id: "wila", nombre: "Kwẽe Zi'j", publico: true },
  { id: "toribio", nombre: "Vxuu Beh", publico: true },
  { id: "tierradentro", nombre: "Tierradentro", publico: true },
  { id: "caldono", nombre: "Uswal Çxhab", publico: false },
]
let posts: { url: string; body: Record<string, unknown> }[] = []

beforeEach(() => {
  posts = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method) posts.push({ url, body: JSON.parse(String(init.body)) })
      const datos = init?.method ? { id: "nueva", principal: true } : url.includes("tabla") ? { filas } : url.includes("territorios") ? { territorios: terrs } : { fuentes: [] }
      return new Response(JSON.stringify(datos), { status: init?.method ? 201 : 200 })
    })
  )
})
afterEach(() => vi.unstubAllGlobals())

describe("/admin/fichas", () => {
  it("filtra lo que falta en Kwẽe Zi'j, guarda con Enter y pasa a la siguiente casilla", async () => {
    const user = userEvent.setup()
    render(<FichasAdminPage />)
    await screen.findByText("3 de 3 conceptos")
    expect(screen.queryByRole("columnheader", { name: "Uswal Çxhab" })).toBeNull()

    await user.selectOptions(screen.getByLabelText("Kwẽe Zi'j"), "falta")
    expect(screen.getByText("2 de 3 conceptos")).toBeTruthy()
    expect(screen.queryByText("Casa")).toBeNull()

    await user.type(screen.getByLabelText("Forma de Acariciar en Kwẽe Zi'j"), "Prueba{Enter}")
    await waitFor(() => expect(posts).toHaveLength(1))
    expect(posts[0]!.url).toBe("/api/admin/fichas/a/escrituras")
    expect(posts[0]!.body).toMatchObject({ forma: "Prueba", territorioId: "wila", fuenteId: "fuente-s01" })
    // La fila sigue a la vista y el cursor pasa a la siguiente vacía.
    const fila = screen.getByText("Acariciar").closest("tr")!
    expect(within(fila).getByText("Prueba")).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByLabelText("Forma de Arroz en Kwẽe Zi'j"))
  })
  it("no guarda una casilla vacía y deja escoger la categoría que falta", async () => {
    const user = userEvent.setup()
    render(<FichasAdminPage />)
    await user.type(await screen.findByLabelText("Forma de Arroz en Kwẽe Zi'j"), "  {Enter}")
    expect(posts).toHaveLength(0)
    await user.selectOptions(screen.getByLabelText("Categoría de Arroz"), "sustantivo")
    await waitFor(() => expect(posts[0]).toEqual({ url: "/api/admin/words/b", body: { category: "sustantivo" } }))
  })
})
