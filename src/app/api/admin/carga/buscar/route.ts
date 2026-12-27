import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { buscarFichasPorEspanol } from "@/lib/fichas/carga-rapida"

/** GET ?q=perro&territorio=toribio → fichas por su español y la forma que ya tienen en ese territorio. */
export async function GET(req: Request) {
  const { error } = await requireRole("editor")
  if (error) return error
  const u = new URL(req.url).searchParams
  return NextResponse.json({ fichas: await buscarFichasPorEspanol(db, u.get("q") ?? "", u.get("territorio") ?? "") })
}
