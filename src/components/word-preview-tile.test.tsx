import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { WordPreviewTile } from "./word-preview-tile"

vi.mock("@/components/preview-audio-button", () => ({ PreviewAudioButton: () => null }))

describe("WordPreviewTile sin ilustración", () => {
  it("muestra la inicial (con su tilde) en un cuadro del mismo tamaño", () => {
    render(<WordPreviewTile word={{ id: "1", spanish: "Laguna", nasaYuwe: "ĩkh", illustrationUrl: null }} onOpen={() => {}} />)
    const cuadro = screen.getByTestId("tile-sin-ilustracion")
    expect(cuadro.textContent).toBe("Ĩ")
  })
  it("con ilustración no muestra la inicial", () => {
    render(<WordPreviewTile word={{ id: "2", spanish: "Casa", nasaYuwe: "Yat", illustrationUrl: "https://x/y.webp" }} onOpen={() => {}} />)
    expect(screen.queryByTestId("tile-sin-ilustracion")).toBeNull()
  })
})
