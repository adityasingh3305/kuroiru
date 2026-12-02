"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Play, Star } from "lucide-react";
import type { AnimeDetail } from "@/lib/types";
import { airStatusColor, formatLabel, titleCase } from "@/lib/format";
import { pickImage, useAniZip } from "@/lib/aniZip";
import { getReleasedEpisodeCount } from "@/lib/stream";
import { useStore } from "@/lib/store";
import WatchlistButton from "../user/WatchlistButton";
import TabInfo from "./tabs/TabInfo";
import TabEpisodes from "./tabs/TabEpisodes";
import TabRelations from "./tabs/TabRelations";
import TabStaff from "./tabs/TabStaff";
import TabMusic from "./tabs/TabMusic";
import TabCommunity from "./tabs/TabCommunity";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TABS = ["Info", "Episodes", "Relations", "Staff", "Music", "Community"] as const;
type Tab = (typeof TABS)[number];

export default function AnimeDetailView({
  id,
  initial,
  inModal = false,
}: {
  id: number;
  initial?: AnimeDetail | null;
  inModal?: boolean;
}) {
  const [anime, setAnime] = useState<AnimeDetail | null>(initial ?? null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [tab, setTab] = useState<Tab>("Info");
  const { data: zip, loading: zipLoading } = useAniZip(id);
  const progress = useStore((s) =>
    anime && s.hydrated ? (s.entries[anime.id]?.progress ?? 0) : 0,
  );

  useEffect(() => {
    if (initial) return;
    const ctrl = new AbortController();
    fetch(`/api/anime/${id}`, { signal: ctrl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(r.status === 404 ? "Anime not found" : "Failed to load");
        return r.json();
      })
      .then((d) => {
        setError(null);
        setAnime(d.anime);
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, [id, initial, retryKey]);

  if (error) {
    return (
      <div className="grid min-h-[40vh] place-items-center p-8 text-center">
        <div>
          <p className="text-base font-medium text-soft sm:text-lg">{error}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setError(null);
              setRetryKey((k) => k + 1);
            }}
            className="mt-4 border-border bg-card hover:border-primary"
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!anime) {
    return (
      <div aria-busy="true">
        <Skeleton className="h-40 w-full rounded-none sm:h-60 sm:rounded-t-xl" />
        <div className="space-y-3 p-4 sm:p-6">
          <Skeleton className="h-7 w-2/3 rounded-md" />
          <Skeleton className="h-4 w-1/3 rounded-md" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const releasedCount = getReleasedEpisodeCount(anime);
  const malId = anime.malId ?? zip?.mappings?.mal_id ?? null;
  const knownUnavailable = !zipLoading && !malId;
  const canWatch =
    anime.status !== "NOT_YET_RELEASED" &&
    (releasedCount === null || releasedCount > 0) &&
    !knownUnavailable;

  const maxResumable = releasedCount ?? anime.episodes;
  const resume = progress > 0 && (!maxResumable || progress < maxResumable);
  const watchHref = resume ? `/watch/${anime.id}?ep=${progress + 1}` : `/watch/${anime.id}`;
  const watchLabel = resume
    ? `Continue · Episode ${progress + 1}`
    : progress > 0 && maxResumable && progress >= maxResumable
      ? "Watch again"
      : "Watch now";

  const statusColor = airStatusColor(anime.status);
  const alt = [anime.native, anime.romaji !== anime.title ? anime.romaji : null].filter(Boolean);
  const fanart = pickImage(zip, "Fanart");
  const bannerSrc = anime.banner || fanart || anime.cover;
  const blurBanner = !anime.banner && !fanart;

  return (
    <article>
      <div
        className="relative h-40 overflow-hidden sm:h-60 sm:rounded-t-xl"
        style={{ background: anime.color ?? "#222" }}
      >
        {bannerSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={bannerSrc}
            alt=""
            className={cn("h-full w-full object-cover", blurBanner && "scale-110 blur-xl")}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/45 to-transparent" />
      </div>

      <div className="relative px-4 pb-6 sm:px-6">
        <div className="-mt-16 flex gap-3.5 sm:-mt-24 sm:gap-6">
          {anime.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={anime.cover}
              alt={anime.title}
              className="relative z-10 h-36 w-24 shrink-0 rounded-lg border border-border object-cover shadow-xl sm:h-60 sm:w-40"
            />
          ) : (
            <div className="relative z-10 h-36 w-24 shrink-0 rounded-lg border border-border bg-secondary shadow-xl sm:h-60 sm:w-40" />
          )}
          <div className="relative z-10 min-w-0 flex-1 self-end">
            <h1 className="text-lg font-bold leading-snug tracking-tight text-foreground sm:text-3xl sm:leading-tight">
              {anime.title}
            </h1>
            {alt.length > 0 && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                {alt.join(" · ")}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-soft sm:text-sm">
              {anime.status && (
                <Badge
                  variant="secondary"
                  className="h-5.5 gap-1.5 bg-card px-2 text-[11px] font-medium text-soft ring-1 ring-border"
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: statusColor }} />
                  {titleCase(anime.status)}
                </Badge>
              )}
              {anime.format && <span>{formatLabel(anime.format)}</span>}
              {anime.year && (
                <span>{[titleCase(anime.season), anime.year].filter(Boolean).join(" ")}</span>
              )}
              {anime.episodes && <span>{anime.episodes} eps</span>}
              {anime.score ? (
                <span className="inline-flex items-center gap-1 font-medium text-planned tabular-nums">
                  <Star className="size-3 fill-planned text-planned" />
                  {(anime.score / 10).toFixed(1)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {canWatch && (
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={watchHref}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-11 w-full gap-2 text-sm font-semibold sm:w-auto sm:px-6",
                )}
              >
                <Play className="size-4 fill-current" />
                {watchLabel}
              </Link>
              {releasedCount !== null && releasedCount > 0 && (
                <span className="hidden text-xs text-dim tabular-nums sm:inline">
                  {anime.episodes && releasedCount < anime.episodes
                    ? `${releasedCount} of ${anime.episodes} eps available`
                    : `${releasedCount} ${releasedCount === 1 ? "episode" : "episodes"} available`}
                </span>
              )}
            </div>
          )}

          <WatchlistButton anime={anime} />
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mt-5 gap-0">
          <div
            className={cn(
              "sticky -mx-4 flex items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur-md sm:-mx-6 sm:px-6",
              inModal ? "top-0 z-20" : "top-14 z-30",
            )}
          >
            <TabsList
              variant="line"
              aria-label="Anime sections"
              className="no-scrollbar min-w-0 flex-1 justify-start gap-0.5 overflow-x-auto p-0 group-data-horizontal/tabs:h-11 [mask-image:linear-gradient(to_right,black_0%,black_88%,transparent_100%)] sm:gap-1 sm:[mask-image:none]"
            >
              {TABS.map((t) => (
                <TabsTrigger
                  key={t}
                  value={t}
                  className="h-11 flex-none shrink-0 rounded-none border-0 px-2.5 text-[13px] font-medium text-muted-foreground hover:text-soft data-active:text-foreground after:h-[2px] after:bg-primary group-data-horizontal/tabs:after:bottom-0 dark:data-active:bg-transparent dark:data-active:text-foreground sm:px-3.5 sm:text-sm"
                >
                  {t}
                </TabsTrigger>
              ))}
            </TabsList>
            {inModal && (
              <Link
                href={`/anime/${anime.id}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "xs" }),
                  "hidden shrink-0 gap-1 text-xs text-muted-foreground hover:text-primary sm:inline-flex",
                )}
              >
                Open page <ExternalLink className="size-3" />
              </Link>
            )}
          </div>

          <TabsContent value="Info" className="pt-5">
            <TabInfo anime={anime} />
          </TabsContent>
          <TabsContent value="Episodes" className="pt-5">
            <TabEpisodes
              anilistId={anime.id}
              progress={progress}
              releasedCount={releasedCount}
              canWatch={canWatch}
            />
          </TabsContent>
          <TabsContent value="Relations" className="pt-5">
            <TabRelations anime={anime} />
          </TabsContent>
          <TabsContent value="Staff" className="pt-5">
            <TabStaff anime={anime} />
          </TabsContent>
          <TabsContent value="Music" className="pt-5">
            <TabMusic animeId={anime.id} />
          </TabsContent>
          <TabsContent value="Community" className="pt-5">
            <TabCommunity animeId={anime.id} />
          </TabsContent>
        </Tabs>
      </div>
    </article>
  );
}
