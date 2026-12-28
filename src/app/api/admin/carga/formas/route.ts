import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { sugerirFormas } from "@/lib/fichas/carga-rapida"

/** GET ?prefijo=al&territorio=toribio → formas existentes que empiezan igual (primero las del territorio). */
export async function GET(req: Request) {
  const { error } = await requireRole("editor")
  if (error) return error
  const u = new URL(req.url).searchParams
  return NextResponse.json({ formas: await sugerirFormas(db, u.get("prefijo") ?? "", u.get("territorio") ?? "") })
}
