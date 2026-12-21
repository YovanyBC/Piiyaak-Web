"use client"

import { useEffect, useState } from "react"
import { Moon, Sun, SunMoon } from "lucide-react"

type Tema = "auto" | "light" | "dark"
const CLAVE = "piiyaak-tema"
const SIGUIENTE: Record<Tema, Tema> = { auto: "light", light: "dark", dark: "auto" }
const NOMBRE: Record<Tema, string> = { auto: "Automático (según el dispositivo)", light: "Claro", dark: "Oscuro" }

function aplicar(t: Tema) {
  const html = document.documentElement
  if (t === "auto") html.removeAttribute("data-theme")
  else html.setAttribute("data-theme", t)
}

/** Modo claro / oscuro / automático. Se recuerda en el dispositivo. */
export function InterruptorTema({ className = "" }: { className?: string }) {
  const [tema, setTema] = useState<Tema>("auto")
  useEffect(() => {
    let t: Tema = "auto"
    try {
      const v = localStorage.getItem(CLAVE)
      if (v === "light" || v === "dark") t = v
    } catch {}
    setTema(t)
    aplicar(t)
  }, [])
  const cambiar = () => {
    const t = SIGUIENTE[tema]
    setTema(t)
    aplicar(t)
    try {
      if (t === "auto") localStorage.removeItem(CLAVE)
      else localStorage.setItem(CLAVE, t)
    } catch {}
  }
  const Icono = tema === "dark" ? Moon : tema === "light" ? Sun : SunMoon
  return (
    <button
      type="button"
      onClick={cambiar}
      aria-label={`Modo de color: ${NOMBRE[tema]}. Cambiar`}
      title={`Modo: ${NOMBRE[tema]}`}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-current/10 ${className}`}
    >
      <Icono className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}
