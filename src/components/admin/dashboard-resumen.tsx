"use client"

import Link from "next/link"
import { ArrowRight, Image as ImageIcon, MapPin, BookMarked, Users, GraduationCap, ShieldCheck, Volume2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatNumber } from "@/lib/admin-utils"
import type { Resumen } from "@/lib/admin/resumen"

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0)

function Barra({ valor, total, color }: { valor: number; total: number; color: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct(valor, total)}%` }} />
    </div>
  )
}

function Seccion({ icono: Icono, titulo, descripcion, href, children }: {
  icono: typeof Volume2
  titulo: string
  descripcion?: string
  href?: string
  children: React.ReactNode
}) {
  return (
    <Card className="rounded-2xl border border-outline-variant/30">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Icono className="h-4 w-4 text-primary" aria-hidden /> {titulo}
            </CardTitle>
            {descripcion && <CardDescription>{descripcion}</CardDescription>}
          </div>
          {href && (
            <Link href={href} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
              Abrir <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function Dato({ n, texto, href, alerta }: { n: number; texto: string; href?: string; alerta?: boolean }) {
  const cuerpo = (
    <>
      <span className={`text-2xl font-bold tabular-nums ${alerta && n > 0 ? "text-tertiary" : "text-foreground"}`}>{formatNumber(n)}</span>
      <span className="text-xs text-muted-foreground">{texto}</span>
    </>
  )
  return href ? (
    <Link href={href} className="flex flex-col rounded-xl border border-outline-variant/30 p-3 hover:border-primary">
      {cuerpo}
    </Link>
  ) : (
    <div className="flex flex-col rounded-xl border border-outline-variant/30 p-3">{cuerpo}</div>
  )
}

/** Secciones del resumen ampliado: medios, territorios, fuentes, comunidad, contenido y calidad. */
export function DashboardResumen({ r }: { r: Resumen }) {
  const m = r.medios
  return (
    <div className="mb-6 space-y-4">
      <Seccion icono={Volume2} titulo="Cobertura de audio e ilustraciones" descripcion={`Sobre ${formatNumber(m.publicadas)} fichas publicadas`}>
        <div className="space-y-4">
          {[
            { t: "Audio", n: m.conAudio, href: "/admin/audios", c: "bg-secondary" },
            { t: "Ilustración", n: m.conIlus, href: "/admin/ilustraciones", c: "bg-primary" },
          ].map((x) => (
            <div key={x.t}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <Link href={x.href} className="font-medium hover:text-primary">
                  {x.t}
                </Link>
                <span className="tabular-nums text-muted-foreground">
                  <b className="text-foreground">{formatNumber(x.n)}</b> con · <b className="text-tertiary">{formatNumber(m.publicadas - x.n)}</b> faltan · {pct(x.n, m.publicadas)}%
                </span>
              </div>
              <Barra valor={x.n} total={m.publicadas} color={x.c} />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Dato n={m.completas} texto="Completas (audio y dibujo)" />
            <Dato n={m.ninguno} texto="Sin audio ni dibujo" alerta />
            <Dato n={m.publicadas - m.conIlus} texto="Sin ilustración" href="/admin/ilustraciones" alerta />
          </div>
        </div>
      </Seccion>

      <div className="grid gap-4 lg:grid-cols-2">
        <Seccion icono={MapPin} titulo="Por territorio" descripcion="Fichas publicadas con forma propia y cuántas tienen audio" href="/admin/fichas">
          <ul className="space-y-3">
            {r.porTerritorio.map((t) => (
              <li key={t.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate">{t.nombre}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    <b className="text-foreground">{formatNumber(t.fichas)}</b> fichas · {formatNumber(t.conAudio)} con audio
                  </span>
                </div>
                <Barra valor={t.conAudio} total={t.fichas} color="bg-secondary" />
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion icono={BookMarked} titulo="Fuentes de las formas" descripcion="De dónde viene cada forma escrita publicada" href="/admin/fuentes">
          <ul className="divide-y divide-outline-variant/20 text-sm">
            {r.porFuente.map((f) => (
              <li key={f.id} className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="min-w-0 truncate">
                  <span className="mr-2 font-mono text-2xs text-muted-foreground">{f.codigo}</span>
                  {f.nombre}
                </span>
                <b className="shrink-0 tabular-nums">{formatNumber(f.formas)}</b>
              </li>
            ))}
          </ul>
        </Seccion>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Seccion icono={ShieldCheck} titulo="Revisión comunitaria">
          <div className="grid grid-cols-2 gap-3">
            <Dato n={r.comunidad.sugerencias} texto="Sugerencias abiertas" href="/admin/sugerencias" alerta />
            <Dato n={r.comunidad.audiosRevision} texto="Audios por revisar" href="/revision/audios" alerta />
            <Dato n={r.comunidad.ilusRevision} texto="Ilustraciones por revisar" alerta />
            <Dato n={r.comunidad.borrados} texto="Borrados por aprobar" alerta />
          </div>
        </Seccion>
        <Seccion icono={Users} titulo="Personas" href="/admin/usuarios">
          <div className="grid grid-cols-2 gap-3">
            <Dato n={r.personas.total} texto="Registradas" />
            <Dato n={r.personas.nuevos7d} texto="Nuevas (7 días)" />
            <Dato n={r.comunidad.colaboradores} texto="Colaboradores" href="/admin/representantes" />
            <Dato n={r.comunidad.representantes} texto="Representantes" href="/admin/representantes" />
          </div>
        </Seccion>
        <Seccion icono={GraduationCap} titulo="Contenido">
          <div className="grid grid-cols-2 gap-3">
            <Dato n={r.contenido.cursosPub} texto={`Cursos publicados de ${r.contenido.cursos}`} href="/admin/cursos" />
            <Dato n={r.contenido.lecciones} texto="Lecciones" href="/admin/cursos" />
            <Dato n={r.contenido.sonidosGrabados} texto={`Sonidos grabados de ${r.contenido.sonidos}`} href="/admin/sonidos" />
            <Dato n={r.contenido.relatos} texto="Relatos" />
          </div>
        </Seccion>
      </div>

      <Seccion icono={ImageIcon} titulo="Calidad de datos" descripcion="Fichas publicadas a las que les falta algo" href="/admin/palabras">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Dato n={r.calidad.sinCategoria} texto="Sin categoría gramatical" alerta />
          <Dato n={r.calidad.sinTema} texto="Sin tema" alerta />
          <Dato n={r.calidad.repetidas} texto="Español repetido (posibles duplicados u homónimos)" alerta />
        </div>
        {r.calidad.ejemplosRepetidas.length > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Repetidas:{" "}
            {r.calidad.ejemplosRepetidas.map((x, i) => (
              <span key={x.es}>
                {i > 0 && ", "}
                <Link href={`/admin/palabras?q=${encodeURIComponent(x.es)}`} className="text-primary hover:underline">
                  {x.es}
                </Link>{" "}
                ({x.n})
              </span>
            ))}
          </p>
        )}
      </Seccion>
    </div>
  )
}
