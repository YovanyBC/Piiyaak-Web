"use client"

import { useState } from "react"
import { Vote, UserPlus, HandHeart, MessageSquarePlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AuthModal } from "@/components/auth-modal"

const PASOS = [
  { icono: UserPlus, titulo: "Crea tu cuenta", texto: "O inicia sesión con tu correo o con Google." },
  { icono: HandHeart, titulo: "Ofrécete como colaborador", texto: "Elige tu territorio. Se activa de inmediato." },
  {
    icono: MessageSquarePlus,
    titulo: "Sugiere cambios",
    texto: "Escritura, audios o significados. Los representantes del territorio revisan y votan antes de publicar.",
  },
]

/** Vista de /revision para quien no ha iniciado sesión: explica cómo participar. */
export function RevisionSinSesion() {
  const [modo, setModo] = useState<"login" | "register" | null>(null)
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12 space-y-8">
      <header className="text-center space-y-3">
        <Vote className="mx-auto h-10 w-10 text-primary" />
        <h1 className="text-2xl sm:text-3xl font-semibold">Revisión comunitaria</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Si hablas o conoces el Nasa Yuwe, puedes ayudar a revisar y completar las fichas del diccionario según la
          forma de tu territorio.
        </p>
      </header>
      <ol className="grid gap-4 sm:grid-cols-3">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="rounded-xl border bg-card p-4 space-y-2">
            <div className="flex items-center gap-2 text-primary">
              <span className="text-sm font-semibold">{i + 1}</span>
              <p.icono className="h-5 w-5" aria-hidden />
            </div>
            <h2 className="font-semibold">{p.titulo}</h2>
            <p className="text-sm text-muted-foreground">{p.texto}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => setModo("register")}>Crear cuenta</Button>
        <Button variant="outline" onClick={() => setModo("login")}>
          Iniciar sesión
        </Button>
      </div>
      {modo ? (
        <AuthModal key={modo} open onOpenChange={(o) => !o && setModo(null)} initialMode={modo} />
      ) : null}
    </main>
  )
}
