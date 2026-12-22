/**
 * Equipo de PIIYAAK (público). Las redes se llenan cuando cada persona
 * comparta sus enlaces: { nombre: "Instagram", url: "https://…" }.
 */
export type Red = { nombre: string; url: string }
export type Integrante = {
  slug: string
  nombre: string
  pueblo: string
  rol: string
  rolLargo?: string
  foto: string
  posicionFoto?: string
  redes: Red[]
}

export const GRUPO_YBC_URL = "https://grupoybc.org"
export const CORREO_CONTACTO = "grupoybc@gmail.com"

export const EQUIPO: Integrante[] = [
  {
    slug: "yovany-baicue",
    nombre: "Yovany Baicue",
    pueblo: "Nasa",
    rol: "Fundador de Grupo YBC · Voz de Wila · Contenido lingüístico",
    rolLargo:
      "Hablante de Wila (Kwẽe Zi'j). Dirige el contenido lingüístico de PIIYAAK: las fichas, las grabaciones y los talleres con la comunidad.",
    foto: "/equipo/yovany-baicue.webp",
    posicionFoto: "center 30%",
    redes: [{ nombre: "Instagram", url: "https://www.instagram.com/yovanybc/" }],
  },
  {
    slug: "mateo-salamanca",
    nombre: "Mateo Salamanca",
    pueblo: "Yanakuna",
    rol: "Cogestor y dinamizador de PIIYAAK",
    rolLargo:
      "Acompaña el proceso desde el componente tecnológico, los cursos y talleres, el seguimiento a la plataforma y la chirimía en las actividades de PIIYAAK.",
    foto: "/equipo/mateo.webp",
    posicionFoto: "60% 30%",
    redes: [{ nombre: "Instagram", url: "https://www.instagram.com/yananty_/" }],
  },
  {
    slug: "uus-pena",
    nombre: "Üus Peña",
    pueblo: "Nasa",
    rol: "Ilustración",
    rolLargo: "Autor de los dibujos originales de las fichas del diccionario.",
    foto: "/equipo/uus.webp",
    posicionFoto: "center 30%",
    redes: [{ nombre: "Instagram", url: "https://www.instagram.com/neehdxi/" }],
  },
  {
    slug: "yulied-mena",
    nombre: "Yulied Mena",
    pueblo: "Pastos",
    rol: "Comunicaciones, fotografía y video",
    foto: "/equipo/yulied.webp",
    posicionFoto: "center 20%",
    redes: [{ nombre: "Instagram", url: "https://www.instagram.com/coralarelis/" }],
  },
  {
    slug: "milena-garcia",
    nombre: "Milena García",
    pueblo: "Wayuu",
    rol: "Comunicaciones, fotografía y video",
    foto: "/equipo/milena.webp",
    posicionFoto: "center 20%",
    redes: [{ nombre: "Instagram", url: "https://www.instagram.com/milegarcia20" }],
  },
]

export const integrante = (slug: string) => EQUIPO.find((p) => p.slug === slug) ?? null
