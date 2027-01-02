"use client"

import Link from "next/link"
import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

/** En el taller: abrirlo para que cada persona entre con su celular. */
export function AbrirEncuentro({ id, abierto, titulo, alCambiar }: { id: string; abierto: boolean; titulo: string | null; alCambiar: () => Promise<void> }) {
  // Solo se pinta después de cargar el taller en el navegador.
  const enlace = typeof window === "undefined" ? "" : `${window.location.origin}/encuentro/${id}`
  const [nombre, setNombre] = useState(titulo ?? "")
  const [error, setError] = useState("")
  const cambiar = async (b: object) => {
    setError("")
    try {
      await pedir(`/api/revision/talleres/${id}/respuestas`, { method: "PATCH", body: JSON.stringify(b) })
      await alCambiar()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  return (
    <section className="flex flex-wrap items-center gap-5 rounded-2xl border-2 border-amarillo-tierra p-4">
      {abierto && enlace && (
        <div className="rounded-xl bg-white p-3"><QRCodeSVG value={enlace} size={168} title="Código para entrar al encuentro" /></div>
      )}
      <div className="min-w-0 flex-1 space-y-3">
        <h2 className="text-lg font-semibold">{abierto ? "Abierto: entren con este código" : "Revisar desde los celulares"}</h2>
        {abierto ? <p className="break-all text-sm">{enlace}</p> : <p className="text-sm text-muted-foreground">Cada persona revisa las palabras en su celular. Nada cambia en las fichas hasta que el equipo lo ajuste.</p>}
        <label className="block max-w-sm text-sm">
          Nombre del encuentro
          <Input className="mt-1" value={nombre} onChange={(e) => setNombre(e.target.value)} onBlur={() => nombre.trim() !== (titulo ?? "") && void cambiar({ titulo: nombre })} />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button variant={abierto ? "outline" : "default"} onClick={() => void cambiar({ abierto: !abierto })}>{abierto ? "Cerrar" : "Abrir el encuentro"}</Button>
          <Button variant="outline" asChild><Link href={`/encuentro/${id}`}>Ver como participante</Link></Button>
          <Button variant="outline" asChild><Link href={`/revision/talleres/${id}/respuestas`}>Ver respuestas</Link></Button>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </section>
  )
}
