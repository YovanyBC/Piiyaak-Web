import Link from "next/link";
import { CORREO_CONTACTO, GRUPO_YBC_URL } from "@/lib/equipo";

const COLUMNAS: { titulo: string; enlaces: { label: string; href: string }[] }[] = [
  {
    titulo: "Aprende",
    enlaces: [
      { label: "Diccionario", href: "/diccionario" },
      { label: "Juegos", href: "/juegos" },
      { label: "Cursos", href: "/cursos" },
      { label: "Sonidos", href: "/sonidos" },
      { label: "Homófonos", href: "/homofonos" },
      { label: "Relatos", href: "/relatos" },
      { label: "Sufijos y prefijos", href: "/gramatica/piezas" },
      { label: "Formar palabras", href: "/gramatica/formar" },
      { label: "Cómo se forman los verbos", href: "/gramatica/verbos" },
      { label: "Sufijos en cada territorio", href: "/gramatica/territorios" },
      { label: "La familia", href: "/parentesco" },
      { label: "Descargar app", href: "/descargar" },
    ],
  },
  {
    titulo: "El proyecto",
    enlaces: [
      { label: "Equipo", href: "/equipo" },
      { label: "Territorios", href: "/territorios" },
      { label: "Fuentes", href: "/fuentes" },
      { label: "Créditos", href: "/creditos" },
      { label: "Revisión comunitaria", href: "/revision" },
      { label: "Apoya PIIYAAK", href: "/apoya" },
      { label: "Preferencias", href: "/preferencias" },
    ],
  },
];

const enlace =
  "rounded-sm text-sm text-crema/75 transition-colors hover:text-crema focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crema";

/**
 * Pie de página compartido: franja de chumbe, marca, enlaces en columnas,
 * contacto y una barra inferior con lo legal.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto bg-montana-deep text-crema">
      <div
        aria-hidden="true"
        className="h-6 w-full"
        style={{ backgroundImage: "url(/identidad/chumbe.webp)", backgroundRepeat: "repeat-x", backgroundSize: "auto 100%" }}
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          {/* Marca */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-crema">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/marca/simbolo-neg.svg" alt="" width={44} height={36} className="h-9 w-11" />
              <span className="font-sans text-xl font-extrabold tracking-wide">PIIYAAK</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-crema/75">
              Para aprender, preservar y fortalecer el Nasa Yuwe, la lengua del pueblo Nasa.
            </p>
            <p className="mt-3 text-xs text-crema/60">
              Un proyecto de{" "}
              <a href={GRUPO_YBC_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-crema/85 underline-offset-2 hover:underline">
                Grupo YBC
              </a>
            </p>
          </div>

          {COLUMNAS.map((c) => (
            <nav key={c.titulo} aria-label={c.titulo}>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-amarillo-tierra">{c.titulo}</h2>
              <ul className="mt-3 space-y-2">
                {c.enlaces.map((e) => (
                  <li key={e.href}>
                    <Link href={e.href} className={enlace}>
                      {e.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Contacto */}
          <div className="col-span-2 md:col-span-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amarillo-tierra">Contacto</h2>
            <ul className="mt-3 space-y-2">
              <li>
                <a href={`mailto:${CORREO_CONTACTO}`} className={enlace}>{CORREO_CONTACTO}</a>
              </li>
              <li>
                <a href="https://wa.me/573107327591" target="_blank" rel="noopener noreferrer" className={enlace}>
                  WhatsApp · 310 732 7591
                </a>
              </li>
              <li>
                <a href={GRUPO_YBC_URL} target="_blank" rel="noopener noreferrer" className={enlace}>
                  grupoybc.org
                </a>
              </li>
              <li>
                <a href="https://www.instagram.com/piiyaak_ybc/" target="_blank" rel="noopener noreferrer" className={enlace}>
                  Instagram · PIIYAAK
                </a>
              </li>
              <li>
                <a href="https://www.instagram.com/grupoybc/" target="_blank" rel="noopener noreferrer" className={enlace}>
                  Instagram · Grupo YBC
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-crema/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-2 px-4 py-4 text-xs text-crema/60 sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} PIIYAAK · Grupo YBC</p>
          <div className="flex items-center gap-4">
            <Link href="/terminos" className="hover:text-crema">Términos y condiciones</Link>
            <Link href="/privacidad" className="hover:text-crema">Privacidad</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
