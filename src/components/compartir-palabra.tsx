"use client"

import { useRef, useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Check, Copy, Download, QrCode } from "lucide-react"

/** Enlace corto de la ficha y su QR, listos para una cartilla o un cartel. */
export function CompartirPalabra({ codigo, palabra }: { codigo: string; palabra: string }) {
  const url = `https://piiyaak.com/p/${codigo}`
  const [abierto, setAbierto] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const caja = useRef<HTMLDivElement>(null)

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // sin permiso del portapapeles: el enlace queda a la vista para copiarlo
    }
  }
  const descargar = () => {
    const svg = caja.current?.querySelector("svg")
    if (!svg) return
    const href = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }))
    const a = document.createElement("a")
    a.href = href
    a.download = `QR ${codigo}.svg`
    a.click()
    URL.revokeObjectURL(href)
  }
  const boton = "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold"
  return (
    <section className="mt-8 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">Compartir esta palabra</h2>
      <p className="mt-1 break-all text-sm">{url}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={boton} onClick={copiar}>
          {copiado ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
          {copiado ? "Copiado" : "Copiar enlace"}
        </button>
        <button type="button" className={boton} aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
          <QrCode className="h-4 w-4" aria-hidden /> {abierto ? "Ocultar QR" : "Ver QR"}
        </button>
      </div>
      {abierto && (
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <div ref={caja} className="rounded-lg bg-white p-2">
            <QRCodeSVG value={url} size={176} level="M" marginSize={4} title={`QR de ${palabra}`} />
          </div>
          <button type="button" className={boton} onClick={descargar}>
            <Download className="h-4 w-4" aria-hidden /> Descargar QR
          </button>
        </div>
      )}
    </section>
  )
}
