"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"

/** Marca por pestaña: ya se redirigió una vez en esta visita. */
export const HOME_REDIRECT_KEY = "piiyaak:home-redirected"

export interface HomeRedirectInput {
  /** Estado de sesión de NextAuth. */
  status: "authenticated" | "unauthenticated" | "loading"
  /** Ruta con la que se cargó el documento (primera página de la pestaña). */
  initialPath: string | null
  /** Si ya se redirigió antes en esta pestaña. */
  alreadyRedirected: boolean
}

/**
 * Decide si la portada debe mandar al diccionario.
 *
 * Solo cuando la persona tiene sesión iniciada y ENTRA al sitio por la
 * portada (abrir piiyaak.com, la app instalada o recargar la primera vez).
 * Si llega a la portada desde dentro del sitio (logo, "Inicio") o ya se
 * redirigió en esta pestaña, se queda en la portada.
 */
export function shouldRedirectHome({
  status,
  initialPath,
  alreadyRedirected,
}: HomeRedirectInput): boolean {
  if (status !== "authenticated") return false
  if (alreadyRedirected) return false
  return initialPath === "/"
}

function readInitialPath(): string | null {
  try {
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined
    if (!nav?.name) return window.location.pathname
    return new URL(nav.name).pathname
  } catch {
    return null
  }
}

/**
 * Con sesión iniciada, la entrada al sitio lleva directo a /diccionario
 * (buscar palabras es el uso más común).
 */
export function useHomeRedirect(target = "/diccionario"): void {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "loading") return
    let alreadyRedirected = false
    try {
      alreadyRedirected = sessionStorage.getItem(HOME_REDIRECT_KEY) === "1"
    } catch {
      // Sin sessionStorage (modo privado estricto): no redirigir nunca,
      // para no atrapar a la persona fuera de la portada.
      return
    }
    if (
      shouldRedirectHome({
        status,
        initialPath: readInitialPath(),
        alreadyRedirected,
      })
    ) {
      try {
        sessionStorage.setItem(HOME_REDIRECT_KEY, "1")
      } catch {
        return
      }
      router.replace(target)
    }
  }, [status, router, target])
}
