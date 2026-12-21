"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  Gamepad2,
  Download,
  ChevronDown,
} from "lucide-react";
import { InstallBanner } from "@/components/pwa/install-banner";
import { InstallSectionLazy } from "@/components/pwa/install-section-lazy";
import { DownloadBanner } from "@/components/download-banner"
import { Reveal } from "@/components/reveal";
import { WordOfDayCard } from "@/components/word-of-day-card";
import { WordDetailCard } from "@/components/word-detail-card";
import { useHomeRedirect } from "@/hooks/use-home-redirect";

/** Los 3 módulos de la plataforma: se eligen desde el hero. */
const MODULES = [
  {
    href: "/diccionario",
    icon: BookOpen,
    title: "Diccionario",
    cta: "Explorar diccionario",
  },
  { href: "/juegos", icon: Gamepad2, title: "Juegos", cta: "Jugar ahora" },
  {
    href: "/cursos",
    icon: GraduationCap,
    title: "Cursos",
    cta: "Ver cursos",
  },
] as const;

function HomeContent() {
  // Con sesión iniciada, entrar al sitio lleva directo al diccionario.
  useHomeRedirect();
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleWordSelect = useCallback((wordId: string) => {
    setSelectedWordId(wordId);
    setDetailOpen(true);
  }, []);

  return (
    <>

      <main id="contenido" className="flex-1">
        {/* Hero — bienvenida a la plataforma */}
        <section data-hero className="relative isolate pb-12 sm:pb-16 pt-28 sm:pt-36 sm:flex sm:min-h-svh sm:flex-col sm:justify-center">
          <div className="absolute inset-0 bg-gradient-to-b from-montana-deep/60 via-montana-deep/35 to-montana-deep/10 z-10" />
          <div
            className="absolute inset-0 opacity-[0.08] z-0"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23173f35' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              backgroundRepeat: "repeat",
            }}
            aria-hidden="true"
          />
          <Image
            src="/banner.webp"
            alt=""
            fill
            sizes="100vw"
            priority
            className="object-cover sm:object-[50%_30%] opacity-100 z-0"
            aria-hidden="true"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          {/* Tinte territorio sobre la foto (multiply): verdor notorio
              sin matar la foto. Orden: foto → tinte → scrim → texto. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[1] bg-territorio/30 mix-blend-multiply"
          />

          <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 text-center z-20">
            <p lang="pbb" className="text-sm sm:text-base font-semibold tracking-wide text-amarillo-tierra" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
              PIIYAAK · Kwe&apos;w yuwe piiynxi yat
            </p>
            <h1
              className="mt-3 text-4xl sm:text-5xl md:text-6xl font-serif font-semibold tracking-tight text-crema"
              style={{ textShadow: "0 2px 8px rgba(0,0,0,0.9), 0 4px 16px rgba(0,0,0,0.7), 0 8px 32px rgba(0,0,0,0.5)" }}
            >
              Una casa para aprender Nasa Yuwe
            </h1>
            <p
              className="mt-4 max-w-2xl mx-auto text-base sm:text-lg text-crema/90 leading-relaxed"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5)" }}
            >
              Busca una palabra, escúchala en la voz de un hablante, mira cómo se
              escribe en cada territorio y practica jugando.
            </p>

            {/* Los 3 módulos de la plataforma, integrados en el banner */}
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              {MODULES.map((m, i) => {
                const Icon = m.icon;
                const principal = i === 0;
                return (
                  <Link
                    key={m.href}
                    href={m.href}
                    className={`group inline-flex items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-medium transition-colors duration-200 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crema ${
                      principal
                        ? "bg-amarillo text-amarillo-foreground shadow-lg hover:bg-amarillo-oscuro hover:shadow-xl sm:px-6"
                        : "border border-crema/40 bg-territorio/50 text-crema hover:bg-crema/15 hover:border-crema/60"
                    }`}
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                    />
                    {principal ? m.cta : m.title}
                  </Link>
                );
              })}
            </div>

            {/* Baja a la sección de descargas */}
            <div className="mt-6 flex justify-center">
              <a
                href="#instalar"
                className="group inline-flex items-center gap-2 rounded-full border border-crema/40 bg-territorio/50 px-5 py-2.5 text-sm font-medium text-crema backdrop-blur-md transition-colors duration-200 hover:bg-crema/15 hover:border-crema/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crema"
              >
                <Download className="h-4 w-4 shrink-0" />
                Descargar app
                <ChevronDown className="h-4 w-4 shrink-0 animate-bounce" />
              </a>
            </div>
          </div>
        </section>

        {/* Download para uso sin conexión */}
        <InstallBanner destino="/#instalar" />
        <Reveal>
          <DownloadBanner />
        </Reveal>

        {/* Palabra del Día — zona territorio lavado. El carrusel de
            palabras sugeridas (más buscadas) vive en /diccionario. */}
        <section className="bg-secondary-container/40">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10">
            <Reveal>
              <WordOfDayCard onWordSelect={handleWordSelect} />
            </Reveal>
          </div>
        </section>
        <InstallSectionLazy />

        {/* Qué es PIIYAAK */}
        <section aria-labelledby="que-es-titulo" className="bg-background">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-12">
            <Reveal>
              <h2 id="que-es-titulo" className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-primary">
                Qué es PIIYAAK
              </h2>
              <p className="mt-3 leading-relaxed text-foreground">
                PIIYAAK es un proyecto de{" "}
                <a href="https://grupoybc.org" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">
                  Grupo YBC
                </a>{" "}
                para preservar y fortalecer el Nasa Yuwe. Trabajamos con lo que ya existe: la palabra de los hablantes y
                los materiales que cada territorio ha construido.
              </p>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Cada palabra conserva su escritura, su territorio y su fuente. Las formas que aún no han revisado los
                hablantes se marcan como tal, porque la lengua la validan las comunidades, en talleres donde también se
                conversa sobre cómo escribirla.
              </p>
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                <Link href="/equipo" className="text-primary underline-offset-2 hover:underline">Conoce al equipo</Link>
                <Link href="/territorios" className="text-primary underline-offset-2 hover:underline">Territorios</Link>
                <Link href="/fuentes" className="text-primary underline-offset-2 hover:underline">Fuentes</Link>
              </p>
            </Reveal>
          </div>
        </section>

        {/* Seguir explorando — accesos directos al índice A-Z y a juegos */}
        <section
          aria-labelledby="seguir-titulo"
          className="bg-secondary-container/50"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
            <Reveal>
              <h2
                id="seguir-titulo"
                className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-primary"
              >
                Sigue explorando
              </h2>
              <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-xl">
                Recorre el índice de la A a la Z o practica lo aprendido jugando.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link
                  href="/diccionario?tab=explore"
                  className="group flex items-center gap-4 rounded-xl border border-territorio/20 bg-background p-4 sm:p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-territorio/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-montana">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold text-foreground">
                      Diccionario
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      Todas las palabras, de la A a la Z.
                    </span>
                  </span>
                </Link>
                <Link
                  href="/juegos"
                  className="group flex items-center gap-4 rounded-xl border border-territorio/20 bg-background p-4 sm:p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-territorio/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-montana">
                    <Gamepad2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block font-semibold text-foreground">
                      Juegos
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      Flashcards, relaciona, completar palabras y ordena.
                    </span>
                  </span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Ficha de palabra (desde la palabra del día) */}
      <WordDetailCard
        key={selectedWordId ?? "none"}
        wordId={selectedWordId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </>
  );
}

export default function Home() {
  return <HomeContent />;
}
