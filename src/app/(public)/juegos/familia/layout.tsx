import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Juegos de la familia en Nasa Yuwe",
  description: "Tres juegos para aprender cómo se nombra a la familia en Nasa Yuwe de Kwẽe Zi'j: ¿Cómo lo llamo?, Arma el árbol y Parejas mi y su.",
  alternates: { canonical: "/juegos/familia" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
