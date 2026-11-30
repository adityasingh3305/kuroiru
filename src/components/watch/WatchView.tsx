"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Info,
  Languages,
  Loader2,
  Play,
  PlayCircle,
  SkipForward,
} from "lucide-react";
import type { AnimeDetail } from "@/lib/types";
import { cleanEpisodeText, splitEpisodes, useAniZip, type AniZipData } from "@/lib/aniZip";
import { useStore } from "@/lib/store";
import {
  STREAM_ORIGIN,
  buildStreamUrl,
  usePlayerPrefs,
  type StreamLang,
} from "@/lib/stream";
import WatchlistButton from "../user/WatchlistButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Ep {
  number: number;
  title: string;
  image?: string;
  airdate?: string;
}

const RANGE = 100;

/** Builds the playable episode list from AniZip metadata, falling back to AniList counts. */
function buildEpisodes(anime: AnimeDetail, zip: AniZipData | null): Ep[] {
  if (anime.status === "NOT_YET_RELEASED") return [];
  const now = Date.now();
  const released = anime.nextAiring ? anime.nextAiring.episode - 1 : Infinity;

  const fromZip: Ep[] = zip?.episodes
    ? splitEpisodes(zip)
        .main.map((e) => ({
          number: Number(e.episode),
          title: cleanEpisodeText(e.title?.en ?? e.title?.["x-jat"]) ?? `Episode ${e.episode}`,
          image: e.image,
          airdate: e.airdate,
          at: e.airDateUtc ? Date.parse(e.airDateUtc) : NaN,
        }))
        .filter((e) => e.number > 0 && e.number <= released)
        .filter((e) => !(anime.status === "RELEASING" && Number.isFinite(e.at) && e.at > now))
        .map(({ at: _at, ...rest }) => rest)
    : [];
  if (fromZip.length > 0) return fromZip;

  let total = anime.episodes ?? (Number.isFinite(released) ? released : 0);
  if (Number.isFinite(released)) total = Math.min(total || released, released);
  if (!total) total = anime.format === "MOVIE" ? 1 : 12;
  return Array.from({ length: total }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` }));
}

function Chip({
  active,
  onClick,
  children,
  title,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.97]",
        active
          ? "border-primary/60 bg-primary/15 text-primary"
          : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export default function WatchView({ anime }: { anime: AnimeDetail }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { data: zip, loading: zipLoading } = useAniZip(anime.id);

  const [ready, setReady] = useState(false);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [range, setRange] = useState<number | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<number | null>(null);
  const lastSaveRef = useRef(0);

  const language = usePlayerPrefs((s) => s.language);
  const autoPlay = usePlayerPrefs((s) => s.autoPlay);
  const autoSkip = usePlayerPrefs((s) => s.autoSkip);
  const autoNext = usePlayerPrefs((s) => s.autoNext);
  const setLanguage = usePlayerPrefs((s) => s.setLanguage);
  const toggle = usePlayerPrefs((s) => s.toggle);

  const progress = useStore((s) => (s.hydrated ? (s.entries[anime.id]?.progress ?? 0) : 0));
  const track = useStore((s) => s.track);

  // Both stores skip SSR hydration; load them once on the client.
  useEffect(() => {
    let alive = true;
    (async () => {
      await usePlayerPrefs.persist.rehydrate();
      if (!useStore.getState().hydrated) {
        await useStore.persist.rehydrate();
        useStore.getState().setHydrated();
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const malId = anime.malId ?? zip?.mappings?.mal_id ?? null;
  const episodes = useMemo(() => buildEpisodes(anime, zip), [anime, zip]);
  const total = episodes.length;

  // Episode: ?ep= wins, then the saved position, then the next unwatched episode.
  const epParam = Number(search.get("ep"));
  const hasParam = Number.isInteger(epParam) && epParam > 0;
  const defaultEp = useMemo(() => {
    if (!ready || total === 0) return null;
    const nums = new Set(episodes.map((e) => e.number));
    const saved = usePlayerPrefs.getState().positions[anime.id];
    if (saved && nums.has(saved.episode)) return saved.episode;
    const first = episodes[0].number;
    const last = episodes[total - 1].number;
    if (progress > 0 && progress < last) {
      const next = episodes.find((e) => e.number > progress);
      if (next) return next.number;
    }
    return first;
    // progress intentionally excluded: only used to pick the starting point
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, episodes, total, anime.id]);

  const current = hasParam && episodes.some((e) => e.number === epParam) ? epParam : defaultEp;

  const goTo = useCallback(
    (n: number, push = true) => {
      const sp = new URLSearchParams(window.location.search);
      sp.set("ep", String(n));
      const url = `${pathname}?${sp.toString()}`;
      if (push) router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [pathname, router],
  );

  // Normalise the URL once we know which episode is playing.
  useEffect(() => {
    if (current && (!hasParam || epParam !== current)) goTo(current, false);
  }, [current, hasParam, epParam, goTo]);

  const idx = current ? episodes.findIndex((e) => e.number === current) : -1;
  const ep = idx >= 0 ? episodes[idx] : null;
  const prev = idx > 0 ? episodes[idx - 1] : null;
  const next = idx >= 0 && idx < total - 1 ? episodes[idx + 1] : null;

  // Snapshot options at episode/language change so toggles don't reload the player.
  const streamUrl = useMemo(() => {
    if (!malId || !current || !ready) return null;
    const p = usePlayerPrefs.getState();
    return buildStreamUrl(malId, current, language, {
      autoPlay: p.autoPlay,
      autoSkip: p.autoSkip,
    });
  }, [malId, current, language, ready]);

  const resumeAt = useMemo(() => {
    if (!current) return 0;
    const saved = usePlayerPrefs.getState().positions[anime.id];
    if (saved && saved.episode === current && saved.time > 15 && saved.time < saved.duration - 30) {
      return saved.time;
    }
    return 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, anime.id, ready]);

  useEffect(() => {
    markedRef.current = null;
    lastSaveRef.current = 0;
  }, [current]);

  const markWatched = useCallback(
    (n: number) => {
      const cur = useStore.getState().entries[anime.id]?.progress ?? 0;
      if (n > cur) track(anime, { progress: n });
    },
    [anime, track],
  );

  // Messages from the embedded player: time updates + completion.
  useEffect(() => {
    if (!current) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== STREAM_ORIGIN) return;
      if (iframeRef.current && e.source !== iframeRef.current.contentWindow) return;
      let data: unknown = e.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (typeof data !== "object" || data === null) return;
      const d = data as Record<string, unknown>;

      let time: number | null = null;
      let duration: number | null = null;
      if (d.type === "watching-log") {
        time = typeof d.currentTime === "number" ? d.currentTime : null;
        duration = typeof d.duration === "number" ? d.duration : null;
      } else if (d.channel === "megacloud" && d.event === "time") {
        time = typeof d.time === "number" ? d.time : null;
        duration = typeof d.duration === "number" ? d.duration : null;
      }

      if (time !== null && duration !== null && duration > 0) {
        const now = Date.now();
        if (now - lastSaveRef.current > 5000) {
          lastSaveRef.current = now;
          usePlayerPrefs.getState().savePosition(anime.id, { episode: current, time, duration });
        }
        if (time / duration >= 0.85 && markedRef.current !== current) {
          markedRef.current = current;
          markWatched(current);
        }
      }

      if (d.event === "complete") {
        markedRef.current = current;
        markWatched(current);
        if (next) {
          usePlayerPrefs
            .getState()
            .savePosition(anime.id, { episode: next.number, time: 0, duration: 0 });
          if (usePlayerPrefs.getState().autoNext) goTo(next.number);
        } else {
          usePlayerPrefs.getState().clearPosition(anime.id);
        }
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [anime.id, current, next, goTo, markWatched]);

  // Keep the active episode visible in the list.
  useEffect(() => {
    if (idx < 0) return;
    setRange(null);
    const el = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    el?.scrollIntoView({ block: "nearest" });
  }, [idx, current]);

  const watched = !!current && current <= progress;
  const activeRange = range ?? (idx >= 0 ? Math.floor(idx / RANGE) : 0);
  const rangeCount = Math.ceil(total / RANGE);
  const visible = episodes.slice(activeRange * RANGE, activeRange * RANGE + RANGE);

  const waiting = !ready || (!malId && zipLoading);

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link
          href={`/anime/${anime.id}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
        >
          <ChevronLeft className="size-4" /> Details
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold tracking-tight sm:text-xl">
          {anime.title}
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── Player column ── */}
        <div className="min-w-0 space-y-3">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
            {waiting ? (
              <Skeleton className="absolute inset-0 rounded-none" />
            ) : !malId ? (
              <Notice>
                Streaming isn&apos;t available for this title because it has no MyAnimeList mapping.
              </Notice>
            ) : total === 0 ? (
              <Notice>No episodes have been released yet.</Notice>
            ) : streamUrl ? (
              <>
                <iframe
                  key={streamUrl}
                  ref={iframeRef}
                  src={streamUrl}
                  title={`${anime.title} — Episode ${current}`}
                  className="absolute inset-0 h-full w-full"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  onLoad={(e) => {
                    setLoadedUrl(streamUrl);
                    if (resumeAt > 0) {
                      e.currentTarget.contentWindow?.postMessage(
                        { event: "seek", time: resumeAt },
                        STREAM_ORIGIN,
                      );
                    }
                  }}
                />
                {loadedUrl !== streamUrl && (
                  <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black">
                    <Loader2 className="size-8 animate-spin text-primary" />
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Controls */}
          {malId && total > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Audio language"
                className="inline-flex h-8 overflow-hidden rounded-lg border border-border bg-card text-xs font-medium"
              >
                {(["sub", "dub"] as StreamLang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={language === l}
                    onClick={() => setLanguage(l)}
                    className={cn(
                      "inline-flex items-center gap-1 px-3 uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      language === l
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {l === "sub" && <Languages className="size-3.5" />}
                    {l}
                  </button>
                ))}
              </div>
              <Chip active={autoPlay} onClick={() => toggle("autoPlay")} title="Applies from the next episode">
                <Play className="size-3.5" /> Auto play
              </Chip>
              <Chip active={autoSkip} onClick={() => toggle("autoSkip")} title="Skip intro/outro (applies from the next episode)">
                <FastForward className="size-3.5" /> Auto skip
              </Chip>
              <Chip active={autoNext} onClick={() => toggle("autoNext")} title="Go to the next episode when one ends">
                <SkipForward className="size-3.5" /> Auto next
              </Chip>

              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={!prev}
                  onClick={() => prev && goTo(prev.number)}
                  className="h-8 gap-1 border-border bg-card px-2.5 text-xs"
                >
                  <ChevronLeft className="size-4" /> Prev
                </Button>
                <Button
                  type="button"
                  size="lg"
                  disabled={!next}
                  onClick={() => next && goTo(next.number)}
                  className="h-8 gap-1 px-2.5 text-xs"
                >
                  Next <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {ep && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-dim">
                  Now playing · {language.toUpperCase()}
                  {total > 0 && ` · ${current}/${episodes[total - 1].number}`}
                </p>
                <p className="truncate text-sm font-semibold sm:text-base">
                  <span className="text-primary tabular-nums">EP {ep.number}</span> · {ep.title}
                </p>
              </div>
              {watched ? (
                <Badge variant="secondary" className="h-6 gap-1 bg-watching/15 px-2 text-watching">
                  <Check className="size-3.5" /> Watched
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => current && markWatched(current)}
                  className="h-8 gap-1.5 border-border bg-background px-3 text-xs"
                >
                  <Check className="size-4" /> Mark as watched
                </Button>
              )}
            </div>
          )}

          <p className="flex items-start gap-1.5 px-1 text-[11px] leading-relaxed text-dim">
            <Info className="mt-0.5 size-3 shrink-0" />
            If an episode doesn&apos;t load, try switching between SUB and DUB. Streams are provided
            by a third-party player and aren&apos;t hosted by Kuroiru.
          </p>

          <WatchlistButton anime={anime} />
        </div>

        {/* ── Episode list ── */}
        <aside className="min-w-0 rounded-xl border border-border bg-card lg:flex lg:max-h-[calc(100vh-7.5rem)] lg:flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <h2 className="text-sm font-semibold">Episodes</h2>
            <span className="text-xs text-dim tabular-nums">
              {total > 0 ? `${progress}/${total} watched` : ""}
            </span>
          </div>

          {rangeCount > 1 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
              {Array.from({ length: rangeCount }, (_, i) => {
                const a = episodes[i * RANGE].number;
                const b = episodes[Math.min(total, (i + 1) * RANGE) - 1].number;
                return (
                  <Chip key={i} active={activeRange === i} onClick={() => setRange(i)}>
                    {a}–{b}
                  </Chip>
                );
              })}
            </div>
          )}

          <div
            ref={listRef}
            className="max-h-[60vh] space-y-1 overflow-y-auto p-2 lg:max-h-none lg:flex-1"
          >
            {waiting ? (
              [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)
            ) : visible.length === 0 ? (
              <p className="py-8 text-center text-sm text-dim">No episodes available.</p>
            ) : (
              visible.map((e) => {
                const active = e.number === current;
                const seen = e.number <= progress;
                return (
                  <button
                    key={e.number}
                    type="button"
                    data-active={active}
                    onClick={() => goTo(e.number)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg border p-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]",
                      active
                        ? "border-primary/60 bg-primary/10"
                        : "border-transparent hover:bg-secondary",
                      seen && !active && "opacity-60",
                    )}
                  >
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-secondary">
                      {e.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={e.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-sm font-medium text-dim">
                          {e.number}
                        </div>
                      )}
                      {active && (
                        <div className="absolute inset-0 grid place-items-center bg-black/55">
                          <PlayCircle className="size-6 text-primary" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-soft">
                        <span className="mr-1 font-semibold text-primary tabular-nums">{e.number}.</span>
                        {e.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-dim">
                        {e.airdate}
                        {seen && <Check className="size-3 text-watching" aria-label="Watched" />}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
          {!waiting && malId && (
            <Link
              href={`/anime/${anime.id}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "m-2 mt-0 h-8 justify-center text-xs text-muted-foreground lg:mt-2",
              )}
            >
              View anime details
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
      <p className="max-w-sm">{children}</p>
    </div>
  );
}
