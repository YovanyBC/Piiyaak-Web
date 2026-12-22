/**
 * Subida de un audio a R2 + su fila MediaAsset (misma validación que el
 * panel: extensión, tamaño y firma binaria). La usan los colaboradores y
 * representantes que suben audios de su territorio.
 */
import type { PrismaClient } from "@prisma/client"
import { audioKey } from "@/lib/media/storage"
import { sha256Hex } from "@/lib/media/hash"
import { detectAudioMime, expectedExtensions } from "@/lib/media/audio"
import { putObject, deleteObject } from "@/lib/r2"

const TIPOS: Record<string, string> = { ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg" }
const MAX = 10 * 1024 * 1024

const extension = (n: string) => {
  const i = n.lastIndexOf(".")
  return i === -1 ? "" : n.slice(i).toLowerCase()
}

export function validarArchivoAudio(nombre: string, bytes: Uint8Array): string | null {
  const ext = extension(nombre)
  if (!TIPOS[ext]) return "Formato no soportado. Usa MP3, WAV u OGG"
  if (bytes.byteLength > MAX) return "El audio no puede superar los 10 MB"
  const real = detectAudioMime(bytes)
  if (!real) return "El archivo no es un audio válido"
  if (!expectedExtensions(real).includes(ext)) return `La extensión ${ext} no coincide con el contenido del audio`
  return null
}

export async function subirAudio(db: PrismaClient, archivo: File, carpeta: string, userId: string) {
  const bytes = new Uint8Array(await archivo.arrayBuffer())
  const error = validarArchivoAudio(archivo.name, bytes)
  if (error) return { ok: false as const, error }
  const buffer = Buffer.from(bytes)
  const key = audioKey(carpeta, archivo.name)
  const tipo = TIPOS[extension(archivo.name)]!
  await putObject(key, buffer, tipo)
  try {
    await db.mediaAsset.create({
      data: { objectKey: key, filename: archivo.name, mimeType: tipo, size: archivo.size, sha256: sha256Hex(buffer), uploadedBy: userId },
    })
  } catch (e) {
    await deleteObject(key).catch(() => {})
    throw e
  }
  return { ok: true as const, objectKey: key }
}
