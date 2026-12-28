import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Sufijos y prefijos del Nasa Yuwe",
  description: "Las piezas con que se forman las palabras en Nasa Yuwe: persona, tiempo, negación, órdenes, lugar y más, con ejemplos.",
  alternates: { canonical: "/gramatica/piezas" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
