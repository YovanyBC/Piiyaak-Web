import type { Metadata } from "next"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { PreferenciasLetras } from "@/components/preferencias-letras"

export const metadata: Metadata = {
  title: "Preferencias",
  description: "Cómo quieres ver y copiar las palabras en Nasa Yuwe: mayúscula inicial, todo en mayúsculas o todo en minúsculas.",
  robots: { index: false },
}

export default function PreferenciasPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Preferencias" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">Preferencias</h1>
      <p className="mt-2 text-sm text-muted-foreground">Se guardan en este dispositivo; no necesitas cuenta.</p>
      <PreferenciasLetras />
    </main>
  )
}
