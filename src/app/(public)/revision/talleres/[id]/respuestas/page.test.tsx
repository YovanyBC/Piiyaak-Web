import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "t1" }) }))
import RespuestasPage from "./page"
import { AbrirEncuentro } from "@/components/encuentro/abrir-encuentro"
import { EncuentrosAbiertos } from "@/components/encuentro/encuentros-abiertos"

const nada = { bien: 0, cambiar: 0 }
const aporte = { id: "a1", persona: "Ana", dibujo: "CAMBIAR", nasa: "CAMBIAR", espanol: "CAMBIAR", formaSugerida: "Yaat", espanolSugerido: "Vivienda", comentarioDibujo: null, comentarioNasa: null, comentarioEspanol: null, contexto: "Se hace en minga", omitida: false }
const base = { dibujoUrl: "https://x.co/d.webp", contexto: null, resumenContexto: null, dibujo: nada, nasaVotos: { bien: 2, cambiar: 1 }, espanolVotos: nada, omitidas: 1 }
const datos = { id: "t1", titulo: "Primer encuentro", abierto: true, participantes: 3, fichas: [{ ...base, id: "f1", nasa: "Yat", espanol: "Casa", estado: "CON_COMENTARIOS", aportes: [aporte] }, { ...base, id: "f2", nasa: "Alku", espanol: "Perro", estado: "ACEPTADA", aportes: [] }] }
const envios: [string, string, Record<string, unknown>][] = []
beforeEach(() => {
  envios.length = 0
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method) envios.push([init.method, url, JSON.parse(String(init.body))])
    if (url === "/api/encuentros") return Response.json({ encuentros: [{ id: "t1", titulo: null, territorio: "Wila", fichas: 25 }] })
    return Response.json(init?.method ? { ok: true } : datos)
  }))
})

describe("respuestas del encuentro", () => {
  it("muestra lo sugerido y pone el resumen en la ficha", async () => {
    render(<RespuestasPage />)
    expect(await screen.findByText("Yaat")).toBeTruthy()
    expect(screen.getByText("Vivienda")).toBeTruthy()
    expect(screen.getByText("Nasa Yuwe: 2 bien, 1 por cambiar")).toBeTruthy()
    fireEvent.change(screen.getByLabelText("Resumen de contexto de Yat"), { target: { value: "La casa se hace en minga." } })
    fireEvent.click(screen.getByRole("button", { name: "Poner en la ficha" }))
    await waitFor(() => expect(envios).toHaveLength(2))
    expect(envios[0]).toEqual(["PATCH", "/api/revision/talleres/t1/respuestas", { fichaId: "f1", resumenContexto: "La casa se hace en minga." }])
    expect(envios[1]).toEqual(["PUT", "/api/admin/words/f1", { culturalContext: "La casa se hace en minga." }])
    fireEvent.click(await screen.findByRole("button", { name: "Aceptadas (1)" }))
    expect(screen.getByText("Alku")).toBeTruthy()
  })

  it("se abre desde el taller, con su código", async () => {
    const alCambiar = vi.fn(async () => {})
    const r = render(<AbrirEncuentro id="t1" abierto={false} titulo={null} alCambiar={alCambiar} />)
    fireEvent.change(screen.getByLabelText("Nombre del encuentro"), { target: { value: "Primer encuentro" } })
    fireEvent.blur(screen.getByLabelText("Nombre del encuentro"))
    fireEvent.click(screen.getByRole("button", { name: "Abrir el encuentro" }))
    await waitFor(() => expect(alCambiar).toHaveBeenCalledTimes(2))
    expect(envios.map((e) => e[2])).toEqual([{ titulo: "Primer encuentro" }, { abierto: true }])
    r.rerender(<AbrirEncuentro id="t1" abierto titulo="Primer encuentro" alCambiar={alCambiar} />)
    expect(screen.getByText(/\/encuentro\/t1$/)).toBeTruthy()
  })

  it("avisa que hay un encuentro abierto", async () => {
    render(<EncuentrosAbiertos />)
    expect((await screen.findByRole("link", { name: /25 palabras para revisar/ })).getAttribute("href")).toBe("/encuentro/t1")
  })
})
