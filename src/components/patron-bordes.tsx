/**
 * Patrón de rombos (rombo de cuatro ventanas, como el chumbe) sobre la foto
 * de los héroes. Se ve hacia los bordes y se desvanece en el centro, para que
 * el texto y el buscador queden limpios.
 */
const ROMBO = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'>` +
    `<g fill='none' stroke='#f5f0e6' stroke-width='2'>` +
    `<path d='M28 4 52 28 28 52 4 28Z'/>` +
    `<path d='M28 15 34 21 28 27 22 21Z M28 29 34 35 28 41 22 35Z M21 22 27 28 21 34 15 28Z M35 22 41 28 35 34 29 28Z'/>` +
    `</g></svg>`
)

export function PatronBordes({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[11] opacity-[0.18] ${className}`}
      style={{
        backgroundImage: `url("data:image/svg+xml,${ROMBO}")`,
        backgroundRepeat: "repeat",
        maskImage: "radial-gradient(ellipse 70% 65% at 50% 50%, transparent 45%, black 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 70% 65% at 50% 50%, transparent 45%, black 100%)",
      }}
    />
  )
}

/** Franja de chumbe para separar secciones (nunca detrás de texto). */
export function FranjaChumbe({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-6 w-full ${className}`}
      style={{ backgroundImage: "url(/identidad/chumbe.webp)", backgroundRepeat: "repeat-x", backgroundSize: "auto 100%" }}
    />
  )
}
