"use client";

import Link from "next/link";

import { PreviewAudioButton } from "@/components/preview-audio-button";

import {
  Heart,
  Loader2,
  MessageCircle,
  Tag,
  LogIn,
  Download,
  CloudOff,
  HardDrive,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { WordDetailSkeleton } from "@/components/skeletons"
import { WordIllustration } from "@/components/dictionary/word-illustration"
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AudioPlayer } from "@/components/audio-player";
import { getCategoryDisplay, type WordDetail } from "./word-detail";
import { CopyButton } from "@/components/copy-button";
import { SugerirCambio } from "@/components/revision/sugerir-cambio";
import { ValidarForma } from "@/components/revision/validar-forma";
import { SelloFicha } from "@/components/revision/sello-ficha";
import { agruparEscrituras } from "@/lib/fichas/ficha-publica";
import { TERRITORIO_POR_DEFECTO, useMiTerritorio } from "@/lib/mi-territorio";
import { useTerritorios } from "@/lib/territorios-cliente";
import { useVerForma } from "@/lib/preferencias-caja";
import { EjemplosFicha } from "@/components/ejemplos-ficha";
import { FormasFicha } from "@/components/formas-ficha";
import { esPalabraDeFamilia } from "@/lib/parentesco";

interface WordContentProps {
  word: WordDetail | null;
  isLoading: boolean;
  categories: string[];
  isFavorite: boolean;
  isTogglingFav: boolean;
  isAuthenticated: boolean;
  isOnline: boolean;
  audioSrc: string | null;
  isCached: boolean;
  isDownloading: boolean;
  downloadProgress: number;
  storageInfo: { percentUsed: number; usedMB: number; quotaMB: number } | null;
  onToggleFavorite: () => void;
  onLoginClick: () => void;
}

export function WordContent({
  word,
  isLoading,
  categories,
  isFavorite,
  isTogglingFav,
  isAuthenticated,
  isOnline,
  audioSrc,
  isCached,
  isDownloading,
  downloadProgress,
  storageInfo,
  onToggleFavorite,
  onLoginClick,
}: WordContentProps) {
  const [miTerritorio] = useMiTerritorio();
  const listaTerr = useTerritorios();
  const verForma = useVerForma();
  if (isLoading) {
    return <WordDetailSkeleton layout="wide" />;
  }

  if (!word) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">No se encontró la palabra</p>
      </div>
    );
  }

  // Sin ilustración la grilla colapsa a una sola columna: WordIllustration
  // retorna null y no se reserva su hueco (misma regla que el skeleton).
  const hasIllustration = Boolean(word.illustrationUrl);
  // Fase 5: si hay ficha comunitaria, su categoría manda (tiene nombres
  // nuevos como «Interrogativo» que la lista vieja no conoce).
  const ficha = word.ficha ?? null;
  const catLabels = ficha?.categoria ? [ficha.categoria] : categories.map(getCategoryDisplay);
  // «Mi territorio»: si la ficha tiene su forma, se muestra esa como título.
  const miEscritura = ficha && miTerritorio ? ficha.escrituras.find((e) => e.territorioId === miTerritorio) ?? null : null;
  const grupos = ficha ? agruparEscrituras(ficha.escrituras, miEscritura ? miTerritorio : null) : { principal: null, otras: [] };
  const escrituraPrincipal = miEscritura ?? ficha?.escrituras.find((e) => e.principal) ?? null;
  const titulo = grupos.principal?.forma ?? word.nasaYuwe;
  const principalTerr = ficha?.escrituras.find((e) => e.principal) ?? null;
  // Audio de la forma del territorio escogido (si la tiene grabada).
  const audioTerritorio =
    miEscritura && miEscritura.forma !== word.nasaYuwe
      ? (ficha?.escrituras.find((e) => e.territorioId === miTerritorio && e.audios?.length)?.audios[0]?.url ?? null)
      : null;
  // Sin forma en el territorio escogido (o en Kwẽe Zi'j, si no escogió): se
  // muestra la principal y se dice de qué territorio es.
  const terrVisto = miTerritorio ?? TERRITORIO_POR_DEFECTO;
  const nombreTerr = (id: string | null | undefined) =>
    listaTerr.find((t) => t.id === id)?.corto || listaTerr.find((t) => t.id === id)?.nombreNasa || null;
  const sinFormaEnMiTerritorio = Boolean(
    ficha && !ficha.escrituras.some((e) => e.territorioId === terrVisto) && principalTerr && principalTerr.territorioId !== terrVisto
  );
  // Territorios que escriben igual que la forma principal (sin el principal).
  const igualEn = grupos.principal?.territorios.filter((t) => t.id !== escrituraPrincipal?.territorioId) ?? [];
  const totalOtros = igualEn.length + grupos.otras.reduce((n, g) => n + g.territorios.length, 0);

  return (
    <div
      className={cn(
        "grid grid-cols-1 md:max-h-[88dvh]",
        hasIllustration && "md:grid-cols-[5fr_7fr]"
      )}
    >
      {/* Columna izquierda (desktop): ilustración grande y fija. En móvil
          sigue apilada arriba con el mismo tamaño de antes. */}
      {hasIllustration && (
        <div className="md:sticky md:top-0 md:self-start md:p-8 md:pr-4">
          <WordIllustration
            url={word.illustrationUrl}
            alt={word.spanish}
            sizes="(max-width: 768px) 100vw, 480px"
            className="mx-auto mb-4 w-full max-w-[16rem] md:mb-0 md:max-w-none"
          />
        </div>
      )}

      {/* Columna derecha: la ficha. Solo scrollea como red de seguridad
          (contexto largo, muchos ejemplos); la ficha típica entra sin scroll. */}
      <div className="md:min-h-0 md:overflow-y-auto md:p-8 md:pl-4">
      {/* Categoría (sin badge de "desconocida": no se muestra al público). */}
      {(catLabels.length > 0 || ficha) && (
        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
          {catLabels.map((label) => (
            <Badge
              key={label}
              variant="secondary"
              className="text-xs gap-1 bg-surface-container-highest text-foreground hover:bg-secondary-container transition-colors cursor-pointer"
            >
              <Tag className="h-3 w-3" />
              {label}
            </Badge>
          ))}
          {/* El sello es el de la forma que se está mostrando (la del territorio escogido o la principal). */}
          {ficha && <SelloFicha sello={(miEscritura ?? principalTerr)?.sello ?? ficha.sello} />}
        </div>
      )}

      {/* Título en Nasa Yuwe (con copiar) y el español debajo. Sin
          pronunciación fonética entre corchetes (Entrega 1). */}
      {word.nasaYuwe ? (
        <>
          <div className="flex items-center gap-1.5">
            <h2
              lang="pbb"
              className="font-sans text-3xl sm:text-4xl font-extrabold tracking-tight text-primary"
            >
              {verForma(titulo)}
            </h2>
            <CopyButton text={verForma(titulo)} />
          </div>
          <p className="mt-0.5 text-lg text-muted-foreground">{word.spanish}</p>
          {ficha && ficha.glosas.length > 0 && (
            <p className="text-sm text-muted-foreground">También: {ficha.glosas.join(", ")}</p>
          )}
          {ficha && (ficha.mismaEscritura?.length ?? 0) > 0 && (
            <p className="text-sm text-muted-foreground">
              Se escribe igual que:{" "}
              {(ficha.mismaEscritura ?? []).map((m, i) => (
                <span key={m.id}>
                  {i > 0 && ", "}
                  <a href={`/palabra/${m.id}`} className="underline underline-offset-2 hover:text-primary">
                    {m.spanish}
                  </a>
                </span>
              ))}
            </p>
          )}
          {sinFormaEnMiTerritorio && (
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Aún no está la escritura de {nombreTerr(terrVisto) ?? "tu territorio"}; se muestra la de{" "}
              {principalTerr?.territorioCorto ?? nombreTerr(principalTerr?.territorioId) ?? "otro territorio"}.
            </p>
          )}
          {escrituraPrincipal?.territorio && (
            <p className="text-xs text-muted-foreground">
              Escritura de{" "}
              <a className="underline underline-offset-2 hover:text-primary" href={`/territorios/${escrituraPrincipal.territorioId}`}>
                {escrituraPrincipal.territorio}
              </a>
            </p>
          )}
          {isAuthenticated && isOnline && word.id && (
            <div className="-ml-2 mt-1">
              <SugerirCambio wordId={word.id} />
            </div>
          )}
          {isAuthenticated && isOnline && (miEscritura ?? principalTerr)?.id && (
            <ValidarForma escrituraId={(miEscritura ?? principalTerr)!.id} />
          )}
        </>
      ) : (
        <h2 className="font-sans text-3xl sm:text-4xl font-extrabold tracking-tight text-primary">
          {word.spanish}
        </h2>
      )}

      <div className="mt-3 flex flex-col gap-3">
        {/* Audio player (uses offline audio src if cached) */}
        {/* «Mi territorio»: el audio de esa forma si existe; si no, el de la
            principal, avisando de qué forma es para no confundir. */}
        <AudioPlayer
          src={audioTerritorio ?? audioSrc ?? (word.audioUrl ? null : (ficha?.mismaEscritura?.find((m) => m.audioUrl)?.audioUrl ?? null))}
          wordLabel={audioTerritorio ? titulo : word.nasaYuwe}
          isCached={audioTerritorio ? false : isCached}
        />
        {miEscritura && !audioTerritorio && word.audioUrl && titulo !== word.nasaYuwe && (
          <p className="-mt-2 text-xs text-muted-foreground">
            El audio es de la forma «{word.nasaYuwe}»
            {principalTerr?.territorioCorto ? ` (${principalTerr.territorioCorto})` : ""}; aún no hay grabación de «{titulo}».
          </p>
        )}

        {/* Offline audio cache status */}
        {word.audioUrl && (
          <div className="flex flex-col gap-2 p-3 rounded-lg bg-gradient-to-br from-surface-container-high to-surface-container-low border border-outline-variant/30">
            {isDownloading ? (
              <>
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-primary animate-bounce" />
                  <span className="text-xs text-muted-foreground">
                    Descargando audio para uso sin conexión...
                  </span>
                </div>
                <Progress value={downloadProgress} className="h-1.5" />
              </>
            ) : isCached ? (
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-secondary" />
                <span className="text-xs text-muted-foreground">
                  Audio disponible sin conexión
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <CloudOff className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {!isOnline
                    ? "Audio disponible solo en línea o guardando como favorita cuando tengas conexión"
                    : "Audio no almacenado — marca como favorito para descargar"}
                </span>
              </div>
            )}

            {/* Storage warning when > 50% used */}
            {storageInfo && storageInfo.percentUsed > 50 && (
              <div className="flex items-center gap-2 mt-1 pt-1 border-t border-border/30">
                <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                <span className={`text-2xs ${storageInfo.percentUsed > 80 ? "text-destructive" : "text-muted-foreground"}`}>
                  Almacenamiento: {storageInfo.usedMB.toFixed(1)} MB / {storageInfo.quotaMB.toFixed(0)} MB ({storageInfo.percentUsed.toFixed(0)}%)
                </span>
              </div>
            )}
          </div>
        )}

        {/* Contexto cultural: solo si hay. */}
        {word.culturalContext && (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-tertiary" />
              Contexto cultural
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed border-l-2 border-terracota pl-3">
              {word.culturalContext}
            </p>
          </div>
        )}

        {/* Ejemplos: la sección se oculta si no hay. */}
        {totalOtros > 0 && (
          <details className="group rounded-lg border border-outline-variant/60 px-3 py-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-foreground">
              <MapPin className="h-4 w-4 text-primary" />
              En otros territorios ({totalOtros})
              <span className="ml-auto text-xs font-normal text-muted-foreground group-open:hidden">Ver</span>
            </summary>
            <div className="mt-2 flex flex-col gap-2 text-sm">
              {igualEn.length > 0 && (
                <p>
                  <span className="text-muted-foreground">Se escribe igual en: </span>
                  {igualEn.map((t, i) => (
                    <span key={`${t.id}-${i}`}>
                      {i > 0 && ", "}
                      <a className="underline-offset-2 hover:underline" href={`/territorios/${t.id}`} title={t.nombre}>{t.corto}</a>
                    </span>
                  ))}
                </p>
              )}
              {grupos.otras.map((g) => (
                <div key={g.forma} className="flex flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span lang="pbb" className="font-semibold text-primary">{g.forma}</span>
                  {g.audioUrl && <PreviewAudioButton src={g.audioUrl} label={g.forma} size="sm" />}
                  <span className="text-muted-foreground">
                    {g.territorios.map((t, i) => (
                      <span key={`${t.id}-${i}`}>
                        {i > 0 && ", "}
                        <a className="underline-offset-2 hover:underline" href={`/territorios/${t.id}`} title={t.nombre}>{t.corto}</a>
                      </span>
                    ))}
                  </span>
                  <SelloFicha sello={g.sello} pequeno />
                </div>
                {g.referencias.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {g.referencias.map((r, i) => (
                      <span key={r}>
                        {i > 0 && " · "}
                        {/^https?:\/\//.test(r) ? (
                          <a className="underline" href={r} target="_blank" rel="noopener noreferrer">{new URL(r).hostname}</a>
                        ) : (
                          r
                        )}
                      </span>
                    ))}
                  </p>
                )}
                </div>
              ))}
            </div>
          </details>
        )}

        {ficha && ficha.temas.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label="Temas">
            {ficha.temas.map((t) => (
              <Badge key={t} variant="outline" className="text-xs font-normal">{t}</Badge>
            ))}
          </div>
        )}

        <FormasFicha fichaId={word.id} />
        <EjemplosFicha fichaId={word.id} antiguos={word.examples} />
        {esPalabraDeFamilia(word.nasaYuwe) && (
          <Link href="/juegos/familia" className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-2 hover:underline">
            Practicar en el juego de la familia →
          </Link>
        )}

        {/* Favorite button */}
        <div className="flex flex-col gap-2 pb-2">
          <Button
            key={isFavorite ? "favorito" : "no-favorito"}
            variant={isFavorite ? "default" : "outline"}
            className={`w-full gap-2 transition-colors ${isFavorite ? "bg-secondary hover:bg-secondary/90 anim-match-pop" : "hover:border-tertiary/50 hover:text-tertiary"}`}
            onClick={onToggleFavorite}
            disabled={isTogglingFav || isDownloading}
          >
            {isTogglingFav ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Heart
                className={`h-4 w-4 ${isFavorite ? "fill-terracota text-terracota" : ""}`}
              />
            )}
            {isFavorite
              ? "Quitar de favoritos"
              : "Guardar en favoritos"}
          </Button>

          {/* Show login hint for non-authenticated users */}
          {!isAuthenticated && (
            <button
              type="button"
              className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
              onClick={onLoginClick}
            >
              <LogIn className="h-3 w-3" />
              Inicia sesión para guardar favoritos
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
