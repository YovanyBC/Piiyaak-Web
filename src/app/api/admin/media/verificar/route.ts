import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { putObject, getR2Client, r2Bucket, publicUrl } from "@/lib/r2"
import { DeleteObjectCommand } from "@aws-sdk/client-s3"

/**
 * GET — revisa la configuración del almacenamiento SIN mostrar las claves:
 * forma de cada valor (el ID de acceso tiene 32 caracteres y el secreto 64),
 * si parecen invertidos, y una prueba real de escribir/leer/borrar un archivo.
 */
export async function GET() {
  const { error } = await requireRole("admin")
  if (error) return error
  const e = process.env
  const id = e.R2_ACCESS_KEY_ID ?? ""
  const sec = e.R2_SECRET_ACCESS_KEY ?? ""
  const hex = (s: string, n: number) => new RegExp(`^[0-9a-f]{${n}}$`).test(s)
  const forma = {
    cuenta: e.R2_ACCOUNT_ID ?? "",
    bucket: e.R2_BUCKET ?? "",
    base: e.R2_PUBLIC_BASE_URL ?? "",
    idAcceso: id ? `${id.length} caracteres${hex(id, 32) ? " (correcto)" : ""}` : "falta",
    secreto: sec ? `${sec.length} caracteres${hex(sec, 64) ? " (correcto)" : ""}` : "falta",
    invertidos: hex(id, 64) && hex(sec, 32),
    espaciosSobrantes: id !== id.trim() || sec !== sec.trim(),
  }
  let prueba = "sin probar"
  try {
    const key = `verificacion/${Date.now()}.txt`
    await putObject(key, Buffer.from("ok"), "text/plain")
    const r = await fetch(publicUrl(key), { cache: "no-store" })
    prueba = r.ok ? "escribir y leer: OK" : `escribe OK, pero la lectura pública dio ${r.status}`
    await getR2Client().send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: key }))
  } catch (err) {
    prueba = `falló: ${(err as Error).name} — ${(err as Error).message}`.slice(0, 300)
  }
  return NextResponse.json({ forma, prueba })
}
