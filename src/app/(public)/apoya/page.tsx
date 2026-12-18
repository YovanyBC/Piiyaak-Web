import type { Metadata } from "next"
import Link from "next/link"
import { HandHeart, Mic, PenLine, Users, HeartHandshake } from "lucide-react"

export const metadata: Metadata = {
  title: "Apoya PIIYAAK",
  description: "Colabora con la escritura de tu territorio, presta tu voz, dona o sé aliado de PIIYAAK.",
}

const WHATSAPP = "573107327591"
const wa = (texto: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`

/**
 * /apoya — Apoya PIIYAAK (textos de 03_TEXTOS.md del paquete). Aquí, y no en
 * las fichas, vive la invitación a colaborar: las fichas muestran solo el
 * material.
 */
export default function ApoyaPage() {
  const opciones = [
    {
      icono: PenLine,
      titulo: "¿Sabes Nasa Yuwe? Colabora con la escritura",
      texto:
        "Ayuda a construir y corregir la escritura de las palabras según tu territorio. Tus propuestas las revisan los representantes elegidos por la comunidad antes de publicarse.",
      boton: "Quiero colaborar",
      href: "/revision/colaborar",
      externo: false,
    },
    {
      icono: Mic,
      titulo: "Presta tu voz",
      texto: "Si hablas Nasa Yuwe, graba palabras y ejemplos de tu territorio.",
      boton: "Quiero grabar",
      href: wa("Hola, quiero grabar mi voz para PIIYAAK"),
      externo: true,
    },
    {
      icono: HandHeart,
      titulo: "Dona",
      texto:
        "Un aporte, único o mensual, para grabaciones, ilustración y servidores. Nequi 310 732 7591 · Daviplata 310 732 7591 · Llave Bre-B @3107327591 · Bancolombia Ahorros 37787777440",
      boton: "WhatsApp",
      href: wa("Hola, quiero apoyar a PIIYAAK"),
      externo: true,
    },
    {
      icono: Users,
      titulo: "Sé aliado",
      texto: "Cabildos, escuelas, universidades y organizaciones que quieran usar o apoyar PIIYAAK.",
      boton: "Escríbenos",
      href: wa("Hola, queremos ser aliados de PIIYAAK"),
      externo: true,
    },
  ]
  return (
    <main className="container mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-2 text-center">
        <HeartHandshake className="mx-auto h-10 w-10 text-primary" />
        <h1 className="text-3xl font-semibold">Apoya PIIYAAK</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">
          PIIYAAK es gratuito. Con tu apoyo grabamos más voces, ilustramos más palabras y llevamos la plataforma a escuelas y
          casas de pensamiento.
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2">
        {opciones.map((o) => (
          <li key={o.titulo} className="flex flex-col gap-2 rounded-xl border p-5">
            <o.icono className="h-6 w-6 text-primary" />
            <h2 className="text-lg font-semibold">{o.titulo}</h2>
            <p className="flex-1 text-sm text-muted-foreground leading-relaxed">{o.texto}</p>
            {o.externo ? (
              <a href={o.href} target="_blank" rel="noopener noreferrer" className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
                {o.boton}
              </a>
            ) : (
              <Link href={o.href} className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
                {o.boton}
              </Link>
            )}
          </li>
        ))}
      </ul>
      <p className="text-center text-sm text-muted-foreground">
        Contacto: <a className="underline" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">WhatsApp 310 732 7591</a> ·{" "}
        <a className="underline" href="mailto:grupoybc@gmail.com">grupoybc@gmail.com</a>
      </p>
    </main>
  )
}
