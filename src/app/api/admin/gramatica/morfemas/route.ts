import { NextResponse } from "next/server"
import { requireRole } from "@/lib/auth"
import { db } from "@/lib/db"
import { morfemasAdmin } from "@/lib/gramatica/datos"

/** GET — sufijos y prefijos para editarlos (editor/admin). */
export async function GET() {
  const { error } = await requireRole("editor")
  if (error) return error
  return NextResponse.json({ morfemas: await morfemasAdmin(db) })
}
