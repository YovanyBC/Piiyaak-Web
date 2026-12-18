"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { Input } from "@/components/ui/input"
import { pedir } from "@/components/revision/textos"

/** /admin/fichas — buscar una palabra para editar sus escrituras por territorio y audios. */
export default function FichasAdminPage() {
  const [q, setQ] = useState("")
  const [res, setRes] = useState<{ id: string; spanish: string; nasaYuwe: string }[]>([])
  useEffect(() => {
    if (q.trim().length < 2) return setRes([])
    const t = setTimeout(() => {
      pedir<{ fichas: typeof res }>(`/api/revision/fichas?q=${encodeURIComponent(q.trim())}`).then((r) => setRes(r.fichas)).catch(() => setRes([]))
    }, 300)
    return () => clearTimeout(t)
  }, [q])
  return (
    <>
      <AdminPageHeader
        title="Fichas por territorio"
        description="Cómo se escribe cada palabra en cada territorio, de qué fuente viene y sus audios. Lo que se agrega aquí queda «sin validar» hasta que lo apruebe la comunidad."
      />
      <Input autoFocus placeholder="Buscar en español o Nasa Yuwe…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
      <ul className="mt-3 space-y-1">
        {res.map((w) => (
          <li key={w.id}>
            <Link href={`/admin/fichas/${w.id}`} className="block rounded-md px-2 py-1 hover:bg-muted">
              <span lang="pbb" className="font-semibold text-primary">{w.nasaYuwe}</span> <span className="text-muted-foreground">— {w.spanish}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
