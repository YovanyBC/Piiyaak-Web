import { notFound, redirect } from "next/navigation"
import { db } from "@/lib/db"
import { palabraDeCodigo } from "@/lib/fichas/enlace-codigo"

/** /p/C-00334 — enlace corto y fijo de una ficha, para las cartillas y los QR. */
export const dynamic = "force-dynamic"

export default async function EnlacePalabra({ params }: { params: Promise<{ codigo: string }> }) {
  const id = await palabraDeCodigo(db, decodeURIComponent((await params).codigo))
  if (!id) notFound()
  redirect(`/palabra/${id}`)
}
