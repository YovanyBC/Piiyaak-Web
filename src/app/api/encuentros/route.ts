import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { encuentrosAbiertos } from "@/lib/fichas/encuentros"

export const dynamic = "force-dynamic"

/** GET: encuentros abiertos (título, fecha y lugar). Sirve a la web y a la app. */
export async function GET() {
  return NextResponse.json({ encuentros: await encuentrosAbiertos(db) })
}
