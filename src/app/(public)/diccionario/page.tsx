"use client";

import { PatronBordes } from "@/components/patron-bordes";
import { SelectorTerritorio } from "@/components/selector-territorio";
import { conTerritorio, useMiTerritorio } from "@/lib/mi-territorio";
import { useTerritorios } from "@/lib/territorios-cliente";
import { useState, useEffect, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import Image from "next/image";
import { Star, List, MapPin, Shapes } from "lucide-react";
import { ExplorarTemas } from "@/components/explorar-temas";
import { InstallBanner } from "@/components/pwa/install-banner";
import { SearchBar } from "@/components/search-bar";
import { WordDetailCard } from "@/components/word-detail-card";
import { ExploreSection } from "@/components/explore-section";
import { SuggestedWordsCarousel } from "@/components/suggested-words-carousel";
import { WordPreviewTile } from "@/components/word-preview-tile";
import { FavoritesHistoryPanel } from "@/components/favorites-history-panel";
import { recordLocalHistory } from "@/lib/demo-storage";
import { offlineFetch } from "@/lib/offline-fetch";
import { getCachedFeaturedWords, setCachedFeaturedWords, type FeaturedWordsSnapshot } from "@/lib/local-db";

import { WordCardSkeleton } from "@/components/skeletons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

interface FeaturedWord {
  id: string;
  spanish: string;
  nasaYuwe: string;
  pronunciation: string | null;
  category: string | null;
  culturalContext: string | null;
  audioUrl: string | null;
  illustrationUrl?: string | null;
  favoriteCount?: number;
}

type TabType = "featured" | "temas" | "explore";

function DiccionarioContent() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  const [featuredWords, setFeaturedWords] = useState<FeaturedWord[]>([]);
  const [miTerritorio] = useMiTerritorio();
  const territorios = useTerritorios();
  const terrActual = miTerritorio ? territorios.find((t) => t.id === miTerritorio) ?? null : null;
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("featured");
  const [featuredError, setFeaturedError] = useState(false);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredRetry, setFeaturedRetry] = useState(0);

  // Favorites/History panel
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<"favorites" | "history">("favorites");

  const featuredGridRef = useRef<HTMLDivElement | null>(null);

  // Fetch featured words
  useEffect(() => {
    const controller = new AbortController();
    const fetchFeatured = async () => {
      setFeaturedLoading(true);
      setFeaturedError(false);
      try {
        // network → snapshot IndexedDB → vacío (offline-first, nunca lanza
        // salvo abort). Error visible solo si no hay ni snapshot.
        const { data, source } = await offlineFetch<FeaturedWordsSnapshot>(
          conTerritorio("/api/dictionary/featured", miTerritorio),
          { signal: controller.signal },
          { read: getCachedFeaturedWords, write: setCachedFeaturedWords },
          { words: [] }
        );
        if (controller.signal.aborted) return;
        setFeaturedWords(data.words ?? []);
        setFeaturedError(source === "empty");
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setFeaturedError(true);
      } finally {
        if (!controller.signal.aborted) setFeaturedLoading(false);
      }
    };
    fetchFeatured();
    return () => controller.abort();
  }, [featuredRetry, miTerritorio]);

  const handleWordClick = (wordId: string) => {
    // Pausa el audio de las vistas previas antes de abrir la ficha.
    document
      .querySelectorAll<HTMLAudioElement>("audio[data-preview-audio]")
      .forEach((el) => el.pause());
    setSelectedWordId(wordId);
    setDetailOpen(true);
  };

  const handleWordSelect = useCallback((wordId: string) => {
    setSelectedWordId(wordId);
    setDetailOpen(true);
  }, []);

  // Record view history when a word detail is opened
  useEffect(() => {
    if (!selectedWordId || !detailOpen || !isAuthenticated) return;

    const userId = (session?.user as { id?: string } | undefined)?.id || 'demo-user';

    const recordHistory = async () => {
      try {
        const res = await fetch("/api/dictionary/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wordId: selectedWordId }),
        });
        if (!res.ok) throw new Error('API error')
      } catch {
        // Fallback to localStorage for demo mode
        recordLocalHistory(userId, selectedWordId);
      }
    };
    recordHistory();
  }, [selectedWordId, detailOpen, isAuthenticated, session]);

  // Open favorites/history panel
  const openPanel = useCallback((tab: "favorites" | "history") => {
    setPanelTab(tab);
    setPanelOpen(true);
  }, []);

  // Open the tab from a ?tab= query param (entry from search "Ver todas")
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab === "explore" || tab === "featured") {
      setActiveTab(tab);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  // Open the panel from a ?panel= query param (cross-page entry from NavBar)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const panel = params.get("panel");
    if (panel === "favorites" || panel === "history") {
      setPanelTab(panel);
      setPanelOpen(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  // Listen for custom events from NavBar to open the panel
  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ tab: "favorites" | "history" }>;
      openPanel(customEvent.detail.tab);
    };
    window.addEventListener("open-panel", handler);
    return () => window.removeEventListener("open-panel", handler);
  }, [openPanel]);

  // Deep-link desde /perfil (?palabra=<wordId>): abre el detalle de la
  // palabra sin pasar por el buscador. Solo lee el param y limpia la URL;
  // el registro de historial de vistas del efecto de arriba sigue intacto.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const palabra = params.get("palabra");
    if (palabra) {
      setSelectedWordId(palabra);
      setDetailOpen(true);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  return (
    <>

      <main id="contenido" className="flex-1">
        {/* Hero del diccionario — foto banner2 con overlay pizarra (mismo
            tratamiento que el hero home; stops reforzados porque la foto
            es clara: muro blanco sobreexpuesto). data-hero: el header
            frosted mide este hero para mutar a sólido al salir de él.
            En móvil el hero mide lo que su contenido (sin min-h-svh) para
            que las palabras sugeridas aparezcan enseguida, sin un vacío
            abajo. sm+: min-h-svh + flex-col con el wrapper centrado
            (sm:my-auto) y anclado arriba en móvil: el panel queda
            centrado en desktop sin saltos al escribir
            (marco de resultados fijo, cero CLS). En móvil el panel va
            primero en el DOM junto al navbar. */}
        <section data-hero className="relative isolate overflow-hidden bg-background min-h-svh pb-6 sm:pb-8 pt-20 sm:pt-24 flex flex-col">
          <Image
            src="/banner2.webp"
            alt=""
            fill
            sizes="100vw"
            priority
            className="object-cover object-[50%_35%] z-0"
            aria-hidden="true"
          />
          {/* Tinte montana sobre la foto (multiply, el scrim ya es
              montana-deep): verdor notorio sin matar la foto clara.
              Orden: foto → tinte → scrim → texto. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[1] bg-montana/25 mix-blend-multiply"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-montana-deep/70 via-montana-deep/55 to-montana-deep/30 z-10" />
          <PatronBordes />
          {/* Foto a pantalla completa: buscador a la derecha (arriba en
              móvil), título a la izquierda y las palabras sugeridas sueltas
              sobre la parte baja de la foto. */}
          <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 z-30 sm:my-auto">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-12">
              <div className="relative z-30 order-1 mx-auto w-full max-w-xl rounded-2xl border border-crema/25 bg-territorio/50 p-4 sm:p-5 backdrop-blur-md shadow-2xl lg:order-2">
                <SearchBar variant="hero-panel" onWordSelect={handleWordSelect} autoFocus />
                <div className="mt-2 flex items-center justify-center gap-3 text-crema">
                  <SelectorTerritorio />
                </div>
              </div>
              <div className="order-2 text-center lg:text-left lg:order-1">
                {/* Jerarquía: subtítulo pequeño (qué es) → título grande →
                    descripción a tamaño de lectura, con ancho limitado. */}
                <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-amarillo-tierra" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                  {terrActual?.subtituloDiccionario || "Diccionario de la lengua del pueblo Nasa"}
                </p>
                <h1
                  lang={terrActual?.tituloDiccionario ? "pbb" : undefined}
                  className="mt-2 text-3xl sm:text-5xl font-sans font-extrabold leading-[1.05] tracking-tight text-crema text-balance"
                  style={{ textShadow: "0 2px 8px rgba(0,0,0,0.9), 0 4px 16px rgba(0,0,0,0.6)" }}
                >
                  {terrActual?.tituloDiccionario || "Diccionario Nasa Yuwe"}
                </h1>
                <p
                  className="mx-auto mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-crema/90 lg:mx-0"
                  style={{ textShadow: "0 2px 6px rgba(0,0,0,0.8)" }}
                >
                  {terrActual?.descripcionDiccionario ||
                    "Busca palabras en Nasa Yuwe y español, escucha a hablantes de cada territorio y conoce de dónde viene cada registro."}
                </p>
                {terrActual && (
                  <a
                    href={`/territorios/${terrActual.id}`}
                    className="mt-5 inline-flex items-center gap-3 rounded-2xl border-b-4 border-amarillo-tierra bg-crema px-4 py-2 text-left text-montana shadow-lg transition-transform hover:-translate-y-0.5"
                  >
                    <MapPin className="h-7 w-7 text-terracota" aria-hidden="true" />
                    <span>
                      <span lang="pbb" className="block text-lg font-semibold leading-tight">
                        {terrActual.lugar || terrActual.nombreNasa || terrActual.corto}
                      </span>
                      <span className="block text-xs text-montana/80">
                        {terrActual.lugarSub || [terrActual.municipio, terrActual.departamento].filter(Boolean).join(", ") || terrActual.nombre}
                      </span>
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Palabras sugeridas, sueltas sobre la foto (sin marco) */}
          <div className="relative z-20 mx-auto mt-8 w-full max-w-7xl px-4 sm:px-6">
            <SuggestedWordsCarousel onWordSelect={handleWordSelect} sobreFoto />
          </div>
        </section>

        <InstallBanner destino="/#instalar" />

        {/* Tabbed Section: Featured | Explore */}
        <section id="explorar" className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)} className="w-full">
            <div className="flex items-center justify-center mb-5">
              <TabsList className="gap-2">
                <TabsTrigger value="featured" className="gap-2">
                  <Star className="h-4 w-4" />
                  Destacadas
                </TabsTrigger>
                <TabsTrigger value="temas" className="gap-2">
                  <Shapes className="h-4 w-4" />
                  Temas
                </TabsTrigger>
                <TabsTrigger value="explore" className="gap-2">
                  <List className="h-4 w-4" />
                  Explorar A-Z
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="featured">
              <div className="text-center mb-4">
                <h2 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-primary">
                  Palabras destacadas
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Las palabras que más ha guardado la comunidad en sus favoritos
                </p>
              </div>

              {featuredLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                  {Array.from({ length: 6 }, (_, i) => (
                    <WordCardSkeleton key={i} />
                  ))}
                </div>
              ) : featuredError ? (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground mb-3">No pudimos cargar las palabras destacadas.</p>
                  <Button variant="outline" size="sm" onClick={() => setFeaturedRetry((r) => r + 1)}>
                    Reintentar
                  </Button>
                </div>
              ) : featuredWords.length > 0 ? (
                <div
                  ref={featuredGridRef}
                  className="anim-stagger-children grid grid-cols-2 items-start gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                >
                  {featuredWords.map((word) => (
                    <WordPreviewTile key={word.id} word={word} onOpen={handleWordClick} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  No hay palabras destacadas por ahora.
                </div>
              )}
            </TabsContent>

            <TabsContent value="temas">
              <ExplorarTemas onWordSelect={handleWordClick} />
            </TabsContent>

            <TabsContent value="explore">
              <ExploreSection onWordSelect={handleWordSelect} />
            </TabsContent>
          </Tabs>
        </section>
      </main>

      {/* Word detail card */}
      <WordDetailCard
        key={selectedWordId ?? "none"}
        wordId={selectedWordId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />

      {/* Favorites & History panel */}
      <FavoritesHistoryPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        initialTab={panelTab}
        onWordSelect={handleWordSelect}
      />
    </>
  );
}

export default function DiccionarioPage() {
  return <DiccionarioContent />;
}
