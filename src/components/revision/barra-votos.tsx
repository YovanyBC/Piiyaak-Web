type Votos = { aFavor: number; emitidos: number; porcentajeAFavor: number; faltanVotos: number; aprobada: boolean }

/** Avance de la votación: votos a favor frente al 75 % y al mínimo de votos. */
export function BarraVotos({ votos, porcentaje = 75, minimo = 3 }: { votos: Votos; porcentaje?: number; minimo?: number }) {
  const ancho = votos.emitidos ? Math.round((votos.aFavor / votos.emitidos) * 100) : 0
  return (
    <div className="space-y-1">
      <div className="relative h-2 rounded-full bg-muted overflow-hidden" aria-hidden="true">
        <div className="h-full bg-emerald-600" style={{ width: `${ancho}%` }} />
        <div className="absolute inset-y-0 w-0.5 bg-foreground/60" style={{ left: `${porcentaje}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {votos.aFavor} a favor de {votos.emitidos} {votos.emitidos === 1 ? "voto" : "votos"}
        {votos.emitidos ? ` (${votos.porcentajeAFavor} %)` : ""} · se necesita {porcentaje} % y al menos {minimo} votos
        {votos.faltanVotos ? ` · faltan ${votos.faltanVotos}` : ""}
      </p>
    </div>
  )
}
