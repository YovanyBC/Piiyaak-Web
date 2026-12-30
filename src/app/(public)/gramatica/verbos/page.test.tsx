import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import VerbosPage from "./page"

vi.mock("@/components/breadcrumbs", () => ({ Breadcrumbs: () => null }))
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }))

describe("/gramatica/verbos", () => {
  it("muestra las reglas con sus ejemplos y la fuente", () => {
    render(<VerbosPage />)
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/Kwẽe Zi'j/)
    expect(screen.getAllByText("dehe'th").length).toBeGreaterThan(0)
    expect(screen.getByText("(ya estoy acostado durmiendo)")).toBeTruthy()
    expect(screen.getByText(/Fuente: equipo PIIYAAK/)).toBeTruthy()
  })
})
