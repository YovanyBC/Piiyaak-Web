import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import ParentescoPage from "./page"

vi.mock("@/components/breadcrumbs", () => ({ Breadcrumbs: () => null }))

describe("Parentesco", () => {
  it("elige la palabra según quién habla y de quién es", async () => {
    render(<ParentescoPage />)
    const caja = () => screen.getByRole("region", { name: "Elegir la palabra" })
    expect(caja().textContent).toContain("Yakthẽ'")
    const user = userEvent.setup()
    await user.click(screen.getByRole("button", { name: "Una mujer" }))
    expect(caja().textContent).toContain("Zxi'sx")
    await user.click(screen.getByRole("button", { name: /Su \(de él/ }))
    expect(caja().textContent).toContain("Ziiy")
    await user.selectOptions(screen.getByLabelText("2. ¿Qué pariente?"), "tios-m")
    expect(caja().textContent).toMatch(/mamá/)
  })
})
