import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import FormarPage from "./page"

vi.mock("@/components/breadcrumbs", () => ({ Breadcrumbs: () => null }))

const VERBOS = [
  { id: "deh", forma: "Deh", spanish: "Dormir", claseVerbo: "ACCION", vocalImperfectivo: "e", raizLarga: null },
  { id: "wee", forma: "Wẽe", spanish: "Tener hambre", claseVerbo: "DESCRIPTIVO", vocalImperfectivo: null, raizLarga: null },
]

describe("Formar palabras", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ verbos: VERBOS }) })))
  })

  it("arma la forma con sus piezas", async () => {
    render(<FormarPage />)
    expect(await screen.findByText("Dehk")).toBeTruthy()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText("¿Quién?"), "1s")
    await user.selectOptions(screen.getByLabelText("¿Cuándo?"), "LEJANO")
    await user.click(screen.getByLabelText(/Negación/))
    expect(await screen.findByText("Dehmeeku'th")).toBeTruthy()
    expect(screen.getByText("no")).toBeTruthy()
    await user.click(screen.getByLabelText(/Negación/))
    await user.selectOptions(screen.getByLabelText("¿Cómo ocurre?"), "PRESENTE")
    expect(await screen.findByText("Dehe'th")).toBeTruthy()
    await user.selectOptions(screen.getByLabelText("¿Cómo ocurre?"), "COSTUMBRE")
    expect(await screen.findByText("Dehe'ku'th")).toBeTruthy()
    await user.click(screen.getByLabelText(/Pues/))
    expect(await screen.findByText("Dehe'ku'thtx")).toBeTruthy()
  })

  it("con querer, él / ella toma la forma estativa", async () => {
    render(<FormarPage />)
    await screen.findByText("Dehk")
    const user = userEvent.setup()
    await user.click(screen.getByLabelText(/Querer/))
    expect(await screen.findByText("Deewẽ'")).toBeTruthy()
  })

  it("orden", async () => {
    render(<FormarPage />)
    await screen.findByText("Dehk")
    await userEvent.setup().selectOptions(screen.getByLabelText("Para"), "orden")
    expect(await screen.findByText("Mdeh")).toBeTruthy()
    expect(screen.queryByLabelText("¿Quién?")).toBeNull()
  })

  it("sin verbos, lo dice", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ verbos: [] }) })))
    render(<FormarPage />)
    expect(await screen.findByText(/Pronto estarán/)).toBeTruthy()
  })
})
