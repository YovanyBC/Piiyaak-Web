import Link from "next/link"
import { ExternalLink, GraduationCap } from "lucide-react"

/** Cursos de Nasa Yuwe del Programa Multilingua (Universidad de Antioquia). La inscripción es por la UdeA. */
export const CURSOS_UDEA = [
  { nombre: "Nasa Yuwe 1", url: "https://www.udea.edu.co/wps/portal/udea/web/inicio/go?goid=portafolioext&q=5851" },
  { nombre: "Nasa Yuwe 2", url: "https://www.udea.edu.co/wps/portal/udea/web/inicio/go?goid=portafolioext&q=6221" },
] as const

export function ConvocatoriaUdea({ compacta = false, conEnlace = true }: { compacta?: boolean; conEnlace?: boolean }) {
  return (
    <div className={`rounded-2xl border border-secondary/30 bg-secondary-container/50 ${compacta ? "p-4" : "p-5 sm:p-6"}`}>
      <div className="flex items-start gap-3">
        <GraduationCap className="mt-0.5 h-7 w-7 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Convocatoria abierta</p>
          <h2 className={`font-sans font-extrabold tracking-tight text-primary ${compacta ? "text-lg" : "text-xl sm:text-2xl"}`}>
            Aprende Nasa Yuwe en la Universidad de Antioquia
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Cursos presenciales del Programa Multilingua. Elige tu nivel e inscríbete directamente en la página de la UdeA.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {CURSOS_UDEA.map((c) => (
              <a
                key={c.nombre}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {c.nombre}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                <span className="sr-only">(abre la página de la UdeA)</span>
              </a>
            ))}
            {conEnlace && (
              <Link href="/curso-udea" className="inline-flex items-center rounded-full border border-primary/30 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/5">
                Más información
              </Link>
            )}
          </div>
          <p className="mt-3 text-sm font-semibold text-primary" lang="pbb">
            ¡Nasa Yuwe piiyaak!
          </p>
        </div>
      </div>
    </div>
  )
}
