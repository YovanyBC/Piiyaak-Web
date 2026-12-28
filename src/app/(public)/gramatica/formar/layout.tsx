import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Formar palabras en Nasa Yuwe",
  description: "Elige un verbo, la persona y el tiempo, y mira cómo se arma la palabra en Nasa Yuwe de Kwẽe Zi'j, pieza por pieza.",
  alternates: { canonical: "/gramatica/formar" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
