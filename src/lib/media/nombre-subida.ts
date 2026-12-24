/**
 * El cortafuegos de Hostinger rechaza (403) las subidas cuyo nombre de
 * archivo lleva apóstrofo (Yu'.mp3, Pu'çxh.mp3) antes de que lleguen a la
 * web. El nombre original solo sirve para emparejar el archivo con su
 * ficha, eso pasa en el navegador; al servidor se envía un nombre seguro.
 */
export function nombreSeguro(nombre: string): string {
  const punto = nombre.lastIndexOf(".")
  const ext = punto > 0 ? nombre.slice(punto).toLowerCase().replace(/[^.a-z0-9]/g, "") : ""
  const base = (punto > 0 ? nombre.slice(0, punto) : nombre)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80)
  return `${base || "archivo"}${ext}`
}

/** El mismo archivo con un nombre que el servidor acepta. */
export function archivoSubible(archivo: File): File {
  const seguro = nombreSeguro(archivo.name)
  return seguro === archivo.name ? archivo : new File([archivo], seguro, { type: archivo.type, lastModified: archivo.lastModified })
}

/**
 * Prepara un audio para subir: lo convierte a Ogg Opus en el navegador
 * (así entran también .m4a, .aac, .webm…) y le pone un nombre seguro.
 * Si la conversión falla, se envía el original con nombre seguro.
 */
export async function audioSubible(archivo: File): Promise<File> {
  const { compressToOpus } = await import("@/lib/audio/compress-audio")
  const r = await compressToOpus(archivo).catch(() => ({ file: archivo }))
  return archivoSubible(r.file)
}
