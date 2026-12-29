import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import JuegosFamiliaPage from "@/app/(public)/juegos/familia/page"

vi.mock("@/components/breadcrumbs", () => ({ Breadcrumbs: () => null }))
vi.mock("next/image", () => ({ default: (p: { alt: string }) => <span>{p.alt}</span> }))

describe("Juegos de la familia", () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ results: [] }) })))
  })

  it("¿Cómo lo llamo?: responde, explica y avanza", async () => {
    render(<JuegosFamiliaPage />)
    const user = userEvent.setup()
    expect(await screen.findByText(/Pregunta 1 de 10/)).toBeTruthy()
    // Nivel 2 bloqueado al empezar.
    expect((screen.getByRole("button", { name: /2\. Hermanos/ }) as HTMLButtonElement).disabled).toBe(true)
    for (let k = 0; k < 10; k++) {
      const botones = screen.getAllByRole("button").filter((b) => b.getAttribute("lang") === "pbb")
      await user.click(botones[0]!)
      expect(screen.getByText(/¡Muy bien!|^Es /)).toBeTruthy()
      await user.click(screen.getByRole("button", { name: /Siguiente|Ver resultado/ }))
    }
    expect(screen.getByText(/de 10/)).toBeTruthy()
    await user.click(screen.getByRole("button", { name: "Otra ronda" }))
    expect(screen.getByText(/Pregunta 1 de 10/)).toBeTruthy()
  })

  it("Arma el árbol: ubicar una palabra y revisar", async () => {
    render(<JuegosFamiliaPage />)
    const user = userEvent.setup()
    await user.click(screen.getByRole("tab", { name: "Arma el árbol" }))
    await user.click(screen.getByRole("button", { name: "Soy mujer" }))
    await user.click(screen.getByRole("button", { name: "Nivel 2" }))
    const banco = within(screen.getByLabelText("Palabras para ubicar"))
    await user.click(banco.getByRole("button", { name: "Luula" }))
    await user.click(screen.getByRole("button", { name: /^Abuela, vacío/ }))
    await user.click(screen.getByRole("button", { name: "Revisar" }))
    expect(screen.getByRole("button", { name: /Abuela: Luula/ })).toBeTruthy()
  })

  it("Parejas: tarjetas boca abajo que se voltean", async () => {
    render(<JuegosFamiliaPage />)
    const user = userEvent.setup()
    await user.click(screen.getByRole("tab", { name: "Parejas: mi y su" }))
    const cartas = screen.getAllByRole("button", { name: "Tarjeta boca abajo" })
    expect(cartas).toHaveLength(12)
    await user.click(cartas[0]!)
    expect(screen.getAllByRole("button", { name: "Tarjeta boca abajo" })).toHaveLength(11)
  })
})
