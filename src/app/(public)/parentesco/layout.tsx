import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Parentesco en Nasa Yuwe (Kwẽe Zi'j)",
  description: "Cómo se nombra a la familia en Nasa Yuwe de Kwẽe Zi'j: depende de quién habla, de la relación y de quién es el pariente.",
  alternates: { canonical: "/parentesco" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
