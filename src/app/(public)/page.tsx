"use client";

import { PatronBordes, FranjaChumbe } from "@/components/patron-bordes";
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
import { ConvocatoriaUdea } from "@/components/convocatoria-udea";
import { WordOfDayCard } from "@/components/word-of-day-card";
import { WordDetailCard } from "@/components/word-detail-card";
import { useHomeRedirect } from "@/hooks/use-home-redirect";
import { useMiTerritorio } from "@/lib/mi-territorio";
import { INICIO_ESPANOL, INICIO_POR_TERRITORIO } from "@/lib/inicio-territorio";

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
  const [miTerritorio] = useMiTerritorio();
  const nasa = miTerritorio ? INICIO_POR_TERRITORIO[miTerritorio] ?? null : null;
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
          <PatronBordes />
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
            {/* Saludo y título: en Nasa Yuwe cuando el visitante eligió un
                territorio que ya tiene sus textos; si no, en español. */}
            <p
              lang={nasa ? "pbb" : undefined}
              className="text-base sm:text-lg font-semibold tracking-wide text-amarillo-tierra"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}
            >
              {nasa ? nasa.saludo : INICIO_ESPANOL.saludo}
              {nasa && <span className="ml-2 text-sm font-normal text-crema/85">· {INICIO_ESPANOL.saludo}</span>}
            </p>
            <h1
              lang={nasa ? "pbb" : undefined}
              className="mt-3 text-4xl sm:text-6xl font-sans font-extrabold leading-[1.05] tracking-tight text-crema text-balance"
              style={{ textShadow: "0 2px 8px rgba(0,0,0,0.9), 0 4px 16px rgba(0,0,0,0.7), 0 8px 32px rgba(0,0,0,0.5)" }}
            >
              {nasa ? nasa.titulo : INICIO_ESPANOL.titulo}
            </h1>
            {nasa && (
              <p className="mt-1 text-lg sm:text-xl font-semibold text-crema/90" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                {INICIO_ESPANOL.titulo}
              </p>
            )}
            <p
              className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-crema/90 leading-relaxed"
              style={{ textShadow: "0 1px 4px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5)" }}
            >
              Busca palabras y escúchalas en la voz de hablantes de cada territorio.
              Explora sus ilustraciones, mira cómo se escriben en tu territorio y
              practica jugando, en la web o en la app, incluso sin conexión.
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

        <FranjaChumbe />

        {/* Por qué PIIYAAK: lo que lo diferencia */}
        <section aria-labelledby="porque-titulo" className="bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
            <h2 id="porque-titulo" className="text-center font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
              Todo para aprender Nasa Yuwe, en un solo lugar
            </h2>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {RAZONES.map((r) => (
                <li key={r.titulo} className="rounded-2xl border border-outline-variant/40 bg-surface-container-low p-5">
                  <span
                    aria-hidden="true"
                    className="block h-10 w-10 bg-primary"
                    style={{ maskImage: `url(${r.icono})`, WebkitMaskImage: `url(${r.icono})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}
                  />
                  <h3 className="mt-3 font-bold text-foreground">{r.titulo}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{r.texto}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Convocatoria: cursos de Nasa Yuwe en la UdeA */}
        <section aria-label="Cursos en la Universidad de Antioquia" className="bg-background">
          <div className="mx-auto max-w-3xl px-4 pb-10 sm:px-6 sm:pb-12">
            <Reveal>
              <ConvocatoriaUdea />
            </Reveal>
          </div>
        </section>

        {/* Palabra del Día — zona territorio lavado. El carrusel de
            palabras sugeridas (más buscadas) vive en /diccionario. */}
        <section className="bg-secondary-container/40">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-10">
            <Reveal>
              <WordOfDayCard onWordSelect={handleWordSelect} />
            </Reveal>
          </div>
        </section>
        <InstallBanner destino="/#instalar" />
        <Reveal>
          <DownloadBanner />
        </Reveal>

        <InstallSectionLazy />

        <FranjaChumbe />

        {/* Qué es PIIYAAK */}
        <section aria-labelledby="que-es-titulo" className="bg-background">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-12">
            <Reveal>
              <div className="flex items-end gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/identidad/sxita-saludando.webp" alt="Sxita saludando" width={96} height={96} className="h-20 w-20 sm:h-24 sm:w-24" loading="lazy" />
                <h2 id="que-es-titulo" className="pb-2 font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
                  Qué es PIIYAAK
                </h2>
              </div>
              <p className="mt-3 leading-relaxed text-foreground">
                PIIYAAK es un proyecto de{" "}
                <a href="https://grupoybc.org" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-2 hover:underline">
                  Grupo YBC
                </a>{" "}
                para preservar y fortalecer el Nasa Yuwe. Reúne la palabra de hablantes de distintos territorios, los
                materiales de las comunidades y propuestas propias, para aprender la lengua y escribirla con criterio.
              </p>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Cada palabra muestra su escritura, su territorio y su fuente. Las formas que aún no han revisado los
                hablantes se marcan como tal: la validación se hace con las comunidades, en talleres donde también se
                construyen acuerdos sobre la escritura.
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
                className="font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-primary"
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

const RAZONES = [
  { icono: "/iconos/sonidos.svg", titulo: "Voces de hablantes", texto: "Cada palabra con audio grabado por hablantes, para escuchar cómo se dice de verdad." },
  { icono: "/iconos/diccionario.svg", titulo: "Tu territorio, tu escritura", texto: "Elige tu territorio y mira la forma que se usa allí, con su fuente a la vista." },
  { icono: "/iconos/juegos.svg", titulo: "Practica jugando", texto: "Juegos y cursos para repasar lo que aprendes, a tu ritmo." },
  { icono: "/iconos/cursos.svg", titulo: "Siempre contigo", texto: "En la web y en la app, con tus favoritas disponibles incluso sin conexión." },
];

export default function Home() {
  return <HomeContent />;
}
