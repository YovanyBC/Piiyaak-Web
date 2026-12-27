import { NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { ordenTerritorio } from "@/lib/fichas/territorios"

/**
 * GET  /api/admin/representantes → territorios con sus representantes (vigentes y anteriores).
 * POST /api/admin/representantes → registra el mandato que eligió la comunidad.
 *   Body: { email, territorioId, elegidoPor?, desde?, hasta? }
 * Solo admin. El sistema no elige a nadie: solo registra lo que decidió la comunidad.
 */
export async function GET() {
  const { error } = await requireRole("admin")
  if (error) return error
  const territorios = (await db.territorio.findMany({
    orderBy: { nombre: "asc" },
    include: { miembros: { where: { rol: "REPRESENTANTE" }, orderBy: { desde: "desc" } } },
  })).sort((a, b) => ordenTerritorio(a.id) - ordenTerritorio(b.id) || a.nombre.localeCompare(b.nombre, "es"))
  const ids = [...new Set(territorios.flatMap((t) => t.miembros.map((m) => m.userId)))]
  const usuarios = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, email: true } })
  const u = new Map<string, { id: string; name: string | null; email: string }>(usuarios.map((x) => [x.id, x]))
  const ahora = new Date()
  return NextResponse.json({
    territorios: territorios.map((t) => ({
      id: t.id,
      nombre: t.nombre,
      corto: t.corto,
      publico: t.publico,
      identidad: {
        nombreNasa: t.nombreNasa,
        nombreOficial: t.nombreOficial,
        otrosNombres: Array.isArray(t.otrosNombres) ? (t.otrosNombres as string[]) : [],
        notaNombre: t.notaNombre,
        municipio: t.municipio,
        departamento: t.departamento,
        descripcion: t.descripcion,
        lugar: t.lugar,
        lugarSub: t.lugarSub,
        tituloDiccionario: t.tituloDiccionario,
        subtituloDiccionario: t.subtituloDiccionario,
        descripcionDiccionario: t.descripcionDiccionario,
        porcentajeAprobacion: t.porcentajeAprobacion,
        minimoVotos: t.minimoVotos,
      },
      porcentajeAprobacion: t.porcentajeAprobacion,
      minimoVotos: t.minimoVotos,
      representantes: t.miembros.map((m) => ({
        id: m.id,
        nombre: u.get(m.userId)?.name ?? null,
        email: u.get(m.userId)?.email ?? null,
        elegidoPor: m.elegidoPor,
        desde: m.desde,
        hasta: m.hasta,
        vigente: m.desde <= ahora && (!m.hasta || m.hasta > ahora),
      })),
    })),
  })
}

export async function POST(req: NextRequest) {
  const { session, error } = await requireRole("admin")
  if (error) return error
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : ""
  const territorioId = typeof b.territorioId === "string" ? b.territorioId : ""
  if (!email || !territorioId) return NextResponse.json({ message: "Faltan el correo o el territorio" }, { status: 400 })
  const user = await db.user.findUnique({ where: { email }, select: { id: true } })
  if (!user) return NextResponse.json({ message: "No hay una cuenta con ese correo. La persona debe crear su cuenta primero." }, { status: 404 })
  const terr = await db.territorio.findUnique({ where: { id: territorioId }, select: { id: true } })
  if (!terr) return NextResponse.json({ message: "Territorio desconocido" }, { status: 400 })
  const ahora = new Date()
  const ya = await db.miembroTerritorio.findFirst({
    where: { userId: user.id, territorioId, rol: "REPRESENTANTE", OR: [{ hasta: null }, { hasta: { gt: ahora } }] },
  })
  if (ya) return NextResponse.json({ message: "Esa persona ya tiene un mandato vigente en este territorio" }, { status: 409 })
  const fecha = (v: unknown) => (typeof v === "string" && v ? new Date(v) : null)
  const m = await db.miembroTerritorio.create({
    data: {
      userId: user.id,
      territorioId,
      rol: "REPRESENTANTE",
      elegidoPor: typeof b.elegidoPor === "string" ? b.elegidoPor.slice(0, 200) : null,
      desde: fecha(b.desde) ?? ahora,
      hasta: fecha(b.hasta),
    },
  })
  await db.auditLog.create({
    data: {
      action: "CREATE",
      entity: "MiembroTerritorio",
      entityId: m.id,
      changes: JSON.stringify({ territorioId, userId: user.id, rol: "REPRESENTANTE", elegidoPor: m.elegidoPor }),
      userId: session.user.id,
    },
  })
  return NextResponse.json({ id: m.id }, { status: 201 })
}
