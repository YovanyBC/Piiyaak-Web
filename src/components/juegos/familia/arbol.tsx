"use client"

import { COLORES, colorDeNudo, LINEAS, NUDOS } from "@/lib/juegos-familia"
import type { Sexo } from "@/lib/parentesco"

/**
 * Árbol pequeño de la familia (SVG). Cada nudo muestra la etiqueta en español
 * y, si hay, un contenido (palabra, «?» o vacío). Se puede tocar un nudo.
 */
export function ArbolFamilia({
  sexoYo,
  visibles,
  contenido = {},
  destacado,
  iluminar = false,
  onTocar,
  estado = {},
}: {
  sexoYo: Sexo
  visibles: string[]
  contenido?: Record<string, string>
  destacado?: string | null
  iluminar?: boolean
  onTocar?: (id: string) => void
  estado?: Record<string, "bien" | "mal" | undefined>
}) {
  const ver = new Set(["yo", ...visibles])
  const pos = new Map(NUDOS.map((n) => [n.id, n]))
  return (
    <svg viewBox="0 0 600 395" className="h-auto w-full" role="img" aria-label="Árbol de la familia">
      {LINEAS.filter(([a, b]) => ver.has(a) && ver.has(b)).map(([a, b]) => {
        const p = pos.get(a)!
        const q = pos.get(b)!
        return <line key={`${a}-${b}`} x1={p.x} y1={p.y + 20} x2={q.x} y2={q.y - 18} stroke="#c4ac82" strokeWidth={1.5} />
      })}
      {NUDOS.filter((n) => ver.has(n.id)).map((n) => {
        const tipo = colorDeNudo(n.id, sexoYo)
        const c = COLORES[tipo]
        const esDestacado = destacado === n.id
        const st = estado[n.id]
        const texto = n.id === "yo" ? (sexoYo === "hombre" ? "Yo (hombre)" : "Yo (mujer)") : contenido[n.id]
        return (
          <g
            key={n.id}
            transform={`translate(${n.x - 46},${n.y - 18})`}
            onClick={onTocar ? () => onTocar(n.id) : undefined}
            style={{ cursor: onTocar ? "pointer" : undefined }}
            role={onTocar ? "button" : undefined}
            aria-label={onTocar ? `${n.etiqueta}${texto ? `: ${texto}` : ", vacío"}` : undefined}
          >
            <g className={st === "mal" ? "animate-[vibrar_0.3s_ease-in-out_2]" : undefined}>
            <rect
              width={92}
              height={38}
              rx={9}
              fill={c.fondo}
              stroke={esDestacado ? "#d7ae55" : st === "mal" ? "#dc2626" : c.borde}
              strokeWidth={esDestacado || (iluminar && esDestacado) ? 3.5 : st ? 2.5 : 1.5}
              opacity={iluminar && !esDestacado && n.id !== "yo" ? 0.55 : 1}
            />
            <text x={46} y={14} textAnchor="middle" fontSize={8.5} fill={n.id === "yo" ? "#f5f0e6" : "#57534e"}>
              {n.id === "yo" ? "" : n.etiqueta}
            </text>
            <text x={46} y={n.id === "yo" ? 23 : 30} textAnchor="middle" fontSize={esDestacado && !texto ? 15 : 12} fontWeight={700} fill={n.id === "yo" ? "#f5f0e6" : "#173f35"} lang="pbb">
              {esDestacado && !texto ? "?" : (texto ?? "")}
            </text>
            </g>
          </g>
        )
      })}
    </svg>
  )
}

export function LeyendaColores() {
  const items: [keyof typeof COLORES, string][] = [
    ["mismo", "Mismo sexo que quien habla"],
    ["contrario", "Sexo contrario"],
    ["relacion", "Se nombra por la relación"],
    ["yo", "Yo"],
  ]
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(([k, t]) => (
        <li key={k} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm border" style={{ background: COLORES[k].fondo, borderColor: COLORES[k].borde }} />
          {t}
        </li>
      ))}
    </ul>
  )
}
