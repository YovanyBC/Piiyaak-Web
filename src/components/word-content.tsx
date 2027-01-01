"use client";

import Link from "next/link";

import { PreviewAudioButton } from "@/components/preview-audio-button";

import {
  Heart,
  Loader2,
  Tag,
  LogIn,
  Download,
  CloudOff,
  HardDrive,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { WordDetailSkeleton } from "@/components/skeletons"
import { WordIllustration } from "@/components/dictionary/word-illustration"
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
import { coincidenciaDe, NOMBRE_COINCIDENCIA } from "@/lib/buscar/ultima";
import { esPalabraDeFamilia } from "@/lib/parentesco";

const TituloSeccion = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>
);

/** «Diccionario… (2005), Pág 137», o el nombre del sitio si es un enlace. */
const textoReferencia = (r: string | null) => {
  if (!r || !/^https?:\/\//.test(r)) return r;
  try {
    return new URL(r).hostname;
  } catch {
    return r;
  }
};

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
  // Si en ese territorio quiere decir otra cosa, se muestra su español.
  const espanol = (miEscritura ?? ficha?.escrituras.find((e) => e.territorioId === TERRITORIO_POR_DEFECTO))?.significado ?? word.spanish;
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
  // Todas las formas, primero la que está de título.
  const filas = ficha ? [...ficha.escrituras].sort((a, b) => Number(b.id === escrituraPrincipal?.id) - Number(a.id === escrituraPrincipal?.id)) : [];
  // Lo que suena: la forma del territorio escogido si tiene grabación; si no, la de la palabra.
  const sonido = audioTerritorio ?? audioSrc ?? (word.audioUrl ? null : (ficha?.mismaEscritura?.find((m) => m.audioUrl)?.audioUrl ?? null)) ?? word.audioUrl ?? null;

  // Si llegó aquí por algo que está dentro de la ficha (Piiyaak → Piiy), se le muestra primero.
  const buscado = coincidenciaDe(word.id);

  // Junto a la palabra (arriba a la derecha lo tapa la X de cerrar la ventana).
  const corazon = (
    <button
      type="button"
      onClick={isAuthenticated ? onToggleFavorite : onLoginClick}
      disabled={isTogglingFav || isDownloading}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? "Quitar de favoritas" : isAuthenticated ? "Guardar en favoritas" : "Inicia sesión para guardar en favoritas"}
      title={isFavorite ? "Quitar de favoritas" : isAuthenticated ? "Guardar en favoritas" : "Inicia sesión para guardar en favoritas"}
      className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-surface-container hover:text-terracota disabled:opacity-50"
    >
      {isTogglingFav ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <Heart className={cn("h-5 w-5", isFavorite && "fill-terracota text-terracota", isFavorite && "anim-match-pop")} />
      )}
    </button>
  );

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
      {/* Arriba, solo lo esencial: categoría, favorito, la palabra con su audio y el español. */}
      <div className="mb-1.5 flex items-center gap-1.5">
        {catLabels.map((label) => (
          <Badge key={label} variant="secondary" className="gap-1 bg-surface-container-highest text-xs text-foreground">
            <Tag className="h-3 w-3" />
            {label}
          </Badge>
        ))}
        {ficha && <SelloFicha sello={(miEscritura ?? principalTerr)?.sello ?? ficha.sello} territorio={escrituraPrincipal?.territorioCorto} />}
      </div>

      {word.nasaYuwe ? (
        <>
          <div className="flex items-center gap-2">
            <h2 lang="pbb" className="font-sans text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
              {verForma(titulo)}
            </h2>
            {sonido && <PreviewAudioButton src={sonido} label={audioTerritorio ? titulo : word.nasaYuwe} />}
            <CopyButton text={verForma(titulo)} />
            {corazon}
          </div>
          <p className="mt-0.5 text-lg text-muted-foreground">{espanol}</p>
          {ficha && ficha.glosas.length > 0 && <p className="text-sm text-muted-foreground">También: {ficha.glosas.join(", ")}</p>}
          {sinFormaEnMiTerritorio && (
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Aún no está la escritura de {nombreTerr(terrVisto) ?? "tu territorio"}; se muestra la de{" "}
              {principalTerr?.territorioCorto ?? nombreTerr(principalTerr?.territorioId) ?? "otro territorio"}.
            </p>
          )}
        </>
      ) : (
        <div className="flex items-center gap-2">
          <h2 className="font-sans text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">{word.spanish}</h2>
          {corazon}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-4">
        {buscado && (
          <p className="rounded-lg bg-surface-container-high px-3 py-2 text-sm" data-testid="buscado">
            <span className="block text-2xs text-muted-foreground">Lo que buscaste · {NOMBRE_COINCIDENCIA[buscado.tipo]}</span>
            <span className="font-semibold text-primary">{buscado.texto}</span>
            {buscado.detalle && <span> — {buscado.detalle}</span>}
          </p>
        )}

        {word.culturalContext && (
          <p className="border-l-2 border-terracota pl-3 text-sm leading-relaxed text-muted-foreground">{word.culturalContext}</p>
        )}

        <EjemplosFicha fichaId={word.id} antiguos={word.examples} />

        {esPalabraDeFamilia(word.nasaYuwe) && (
          <Link href="/juegos/familia" className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-2 hover:underline">
            Practicar en el juego de la familia →
          </Link>
        )}

        {/* Todo lo demás, para quien quiera saber más o colaborar. */}
        <details className="group rounded-xl border border-outline-variant/60" data-testid="mas-detalles" open={buscado?.tipo === "forma" || buscado?.tipo === "conjugacion" || undefined}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
            Más detalles
            <ChevronDown className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="flex flex-col divide-y divide-outline-variant/40 border-t border-outline-variant/40 px-4 text-sm [&>*]:py-4">
            {filas.length > 0 && (
              <section>
                <TituloSeccion>En cada territorio</TituloSeccion>
                <ul className="flex flex-col gap-1">
                  {filas.map((e) => (
                    <li key={e.id} className="grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <div className="min-w-0">
                        <span className="flex items-center gap-1">
                          <span lang="pbb" className="break-words text-base font-semibold text-primary">
                            {verForma(e.forma)}
                          </span>
                          {e.audios[0] && <PreviewAudioButton src={e.audios[0].url} label={e.forma} size="sm" />}
                        </span>
                        {(e.significado ?? word.spanish) !== espanol && <span className="block text-sm">{e.significado ?? word.spanish}</span>}
                        {e.territorio && (
                          <a href={`/territorios/${e.territorioId}`} title={e.territorio} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
                            {e.territorioCorto ?? e.territorio}
                          </a>
                        )}
                      </div>
                      <SelloFicha sello={e.sello} territorio={e.territorioCorto} referencia={textoReferencia(e.referencia)} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <FormasFicha fichaId={word.id} />

            {ficha && (ficha.temas.length > 0 || (ficha.mismaEscritura?.length ?? 0) > 0) && (
              <section className="flex flex-col gap-3">
                {(ficha.mismaEscritura?.length ?? 0) > 0 && (
                  <div>
                    <TituloSeccion>Se escribe igual</TituloSeccion>
                    <div className="flex flex-wrap gap-2">
                      {(ficha.mismaEscritura ?? []).map((m) => (
                        <a key={m.id} href={`/palabra/${m.id}`} className="inline-flex min-h-8 items-center rounded-full border border-outline-variant/60 px-3 text-sm hover:border-primary">
                          {m.spanish}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {ficha.temas.length > 0 && (
                  <div>
                    <TituloSeccion>Temas</TituloSeccion>
                    <div className="flex flex-wrap gap-1.5">
                      {ficha.temas.map((t) => (
                        <Badge key={t} variant="outline" className="text-xs font-normal">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {sonido && (
              <section className="flex flex-col gap-2">
                <TituloSeccion>Audio</TituloSeccion>
                <AudioPlayer src={sonido} wordLabel={audioTerritorio ? titulo : word.nasaYuwe} isCached={audioTerritorio ? false : isCached} />
                {miEscritura && !audioTerritorio && word.audioUrl && titulo !== word.nasaYuwe && (
                  <p className="text-xs text-muted-foreground">
                    Suena «{word.nasaYuwe}»{principalTerr?.territorioCorto ? ` (${principalTerr.territorioCorto})` : ""}.
                  </p>
                )}
                {word.audioUrl && (
                  <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {isDownloading ? (
                      <>
                        <span className="flex items-center gap-2">
                          <Download className="h-4 w-4 animate-bounce text-primary" /> Descargando audio para uso sin conexión...
                        </span>
                        <Progress value={downloadProgress} className="h-1.5" />
                      </>
                    ) : isCached ? (
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-secondary" /> Audio disponible sin conexión
                      </span>
                    ) : (
                      !isOnline && (
                        <span className="flex items-center gap-2">
                          <CloudOff className="h-4 w-4" />
                          Audio disponible solo en línea o guardando como favorita cuando tengas conexión
                        </span>
                      )
                    )}
                    {storageInfo && storageInfo.percentUsed > 50 && (
                      <span className={cn("flex items-center gap-2", storageInfo.percentUsed > 80 && "text-destructive")}>
                        <HardDrive className="h-3.5 w-3.5" />
                        Almacenamiento: {storageInfo.usedMB.toFixed(1)} MB / {storageInfo.quotaMB.toFixed(0)} MB ({storageInfo.percentUsed.toFixed(0)}%)
                      </span>
                    )}
                  </div>
                )}
              </section>
            )}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
              {isAuthenticated && isOnline && word.id && (
                <div className="-ml-2">
                  <SugerirCambio wordId={word.id} />
                </div>
              )}
              {!isAuthenticated && (
                <button type="button" className="inline-flex min-h-9 items-center gap-1.5 transition-colors hover:text-primary" onClick={onLoginClick}>
                  <LogIn className="h-3.5 w-3.5" aria-hidden />
                  Inicia sesión para guardar favoritas o colaborar
                </button>
              )}
              <Link href="/fuentes" className="ml-auto inline-flex min-h-9 items-center underline underline-offset-2 hover:text-primary">
                Fuentes
              </Link>
            </div>
            {isAuthenticated && isOnline && (miEscritura ?? principalTerr)?.id && <ValidarForma escrituraId={(miEscritura ?? principalTerr)!.id} />}
          </div>
        </details>
      </div>
      </div>
    </div>
  );
}
