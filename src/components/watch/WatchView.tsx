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
  RotateCw,
  SkipForward,
} from "lucide-react";
import type { AnimeDetail } from "@/lib/types";
import { cleanEpisodeText, splitEpisodes, useAniZip, type AniZipData } from "@/lib/aniZip";
import { useStore } from "@/lib/store";
import {
  STREAM_ORIGIN,
  buildStreamUrl,
  getReleasedEpisodeCount,
  isEpisodeReleased,
  usePlayerPrefs,
  type StreamLang,
} from "@/lib/stream";
import WatchlistButton from "../user/WatchlistButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { BorderBeam } from "@/components/ui/border-beam";
import { cn } from "@/lib/utils";

interface Ep {
  number: number;
  title: string;
  image?: string;
  airdate?: string;
}

const RANGE = 100;
const IFRAME_LOAD_TIMEOUT_MS = 6500;

/** Builds the playable episode list from AniZip metadata, falling back to AniList counts. */
function buildEpisodes(anime: AnimeDetail, zip: AniZipData | null): Ep[] {
  const releasedCount = getReleasedEpisodeCount(anime);
  if (releasedCount === 0) return [];

  const maxReleased = releasedCount ?? Infinity;
  const now = Date.now();

  const fromZip: Ep[] = zip?.episodes
    ? splitEpisodes(zip)
        .main.map((e) => ({
          number: Number(e.episode),
          title: cleanEpisodeText(e.title?.en ?? e.title?.["x-jat"]) ?? `Episode ${e.episode}`,
          image: e.image,
          airdate: e.airdate,
          airDateUtc: e.airDateUtc,
        }))
        .filter((e) => e.number > 0 && e.number <= maxReleased)
        .filter((e) => anime.status !== "RELEASING" || isEpisodeReleased(e.airDateUtc, now))
        .map(({ airDateUtc: _airDateUtc, ...rest }) => rest)
    : [];
  if (fromZip.length > 0) return fromZip;

  let total = anime.episodes ?? (Number.isFinite(maxReleased) ? maxReleased : 0);
  if (Number.isFinite(maxReleased)) total = Math.min(total || maxReleased, maxReleased);
  if (!total) total = anime.format === "MOVIE" ? 1 : 12;
  return Array.from({ length: total }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` }));
}

function ToggleChip({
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
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      aria-pressed={active}
      title={title}
      className={cn(
        "h-9 justify-center gap-1.5 px-2.5 text-xs font-medium transition-colors sm:h-8",
        active
          ? "border-primary/60 bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary dark:border-primary/60 dark:bg-primary/15 dark:hover:bg-primary/20"
          : "border-border bg-background/60 text-muted-foreground hover:text-foreground dark:bg-background/60",
      )}
    >
      {children}
    </Button>
  );
}

export default function WatchView({ anime }: { anime: AnimeDetail }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const { data: zip, loading: zipLoading } = useAniZip(anime.id);

  const [ready, setReady] = useState(false);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [stalledUrl, setStalledUrl] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [rangeOverride, setRangeOverride] = useState<{ ep: number | null; idx: number } | null>(
    null,
  );
  const [showPrefHint, setShowPrefHint] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markedRef = useRef<number | null>(null);
  const completedRef = useRef<number | null>(null);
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
  const paramInList = hasParam && episodes.some((e) => e.number === epParam);
  // Wait for AniZip before rejecting a deep-linked ?ep= that might exist in full metadata.
  const resolvingParam = hasParam && !paramInList && zipLoading;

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

  const current = resolvingParam ? null : paramInList ? epParam : defaultEp;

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

  // Normalise the URL once we know which episode is playing (never clobber ?ep= while AniZip loads).
  useEffect(() => {
    if (resolvingParam || !current) return;
    if (!hasParam || epParam !== current) goTo(current, false);
  }, [resolvingParam, current, hasParam, epParam, goTo]);

  const idx = current ? episodes.findIndex((e) => e.number === current) : -1;
  const ep = idx >= 0 ? episodes[idx] : null;
  const prev = idx > 0 ? episodes[idx - 1] : null;
  const next = idx >= 0 && idx < total - 1 ? episodes[idx + 1] : null;

  // Snapshot options at episode/language/reload change so toggles don't reload mid-playback.
  const streamUrl = useMemo(() => {
    if (!malId || !current || !ready) return null;
    const p = usePlayerPrefs.getState();
    return buildStreamUrl(malId, current, language, {
      autoPlay: p.autoPlay,
      autoSkip: p.autoSkip,
    });
    // reloadNonce intentionally included so manual reload picks up updated autoPlay/autoSkip prefs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [malId, current, language, ready, reloadNonce]);

  const iframeKey = streamUrl ? `${streamUrl}#${reloadNonce}` : "";

  // Safety timeout so the opaque loading overlay cannot trap the player if onLoad is slow/blocked.
  useEffect(() => {
    if (!streamUrl || loadedUrl === iframeKey) return;
    const timer = window.setTimeout(() => setStalledUrl(iframeKey), IFRAME_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [streamUrl, iframeKey, loadedUrl]);

  useEffect(() => {
    markedRef.current = null;
    completedRef.current = null;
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

      if (
        time !== null &&
        duration !== null &&
        Number.isFinite(time) &&
        Number.isFinite(duration) &&
        time >= 0 &&
        duration > 0 &&
        time <= duration * 1.1
      ) {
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

      if (d.event === "complete" && completedRef.current !== current) {
        completedRef.current = current;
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

  // Keep the active episode visible inside the episode list container ONLY (never scroll the page).
  useEffect(() => {
    if (idx < 0) return;
    const container = listRef.current;
    const el = container?.querySelector<HTMLElement>('[data-active="true"]');
    if (!container || !el) return;
    const top = el.offsetTop - container.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < container.scrollTop) {
      container.scrollTo({ top: Math.max(0, top - 8), behavior: "smooth" });
    } else if (bottom > container.scrollTop + container.clientHeight) {
      container.scrollTo({ top: bottom - container.clientHeight + 8, behavior: "smooth" });
    }
  }, [idx, current]);

  const handleDeferredToggle = (key: "autoPlay" | "autoSkip") => {
    toggle(key);
    setShowPrefHint(true);
  };

  const handleReloadPlayer = () => {
    setShowPrefHint(false);
    setStalledUrl(null);
    setReloadNonce((n) => n + 1);
  };

  const watched = !!current && current <= progress;
  const watchedCount = useMemo(
    () => (progress > 0 ? episodes.filter((e) => e.number <= progress).length : 0),
    [episodes, progress],
  );
  const activeRange =
    rangeOverride && rangeOverride.ep === current
      ? rangeOverride.idx
      : idx >= 0
        ? Math.floor(idx / RANGE)
        : 0;
  const rangeCount = Math.ceil(total / RANGE);
  const visible = episodes.slice(activeRange * RANGE, activeRange * RANGE + RANGE);

  const waiting = !ready || resolvingParam || (!malId && zipLoading);
  const isIframeLoading = Boolean(streamUrl) && loadedUrl !== iframeKey && stalledUrl !== iframeKey;
  const isIframeStalled = Boolean(streamUrl) && loadedUrl !== iframeKey && stalledUrl === iframeKey;

  return (
    <div className="mx-auto max-w-[1500px]">
      <div className="mb-3 flex items-center gap-2.5 sm:gap-3">
        <Link
          href={`/anime/${anime.id}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "h-9 shrink-0 gap-1 border-border bg-card px-2.5 text-xs font-medium text-muted-foreground hover:border-primary/60 hover:text-foreground sm:h-8",
          )}
        >
          <ChevronLeft className="size-4" />
          <span>Details</span>
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-base font-bold tracking-tight text-foreground sm:text-xl">
          {anime.title}
        </h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* ── Player column ── */}
        <div className="min-w-0 space-y-3">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-black shadow-lg">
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
                  key={iframeKey}
                  ref={iframeRef}
                  src={streamUrl}
                  title={`${anime.title} — Episode ${current}`}
                  className="absolute inset-0 h-full w-full border-0"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  onLoad={(e) => {
                    setLoadedUrl(iframeKey);
                    setStalledUrl(null);
                    // Read fresh saved position at load time so SUB <-> DUB switches resume seamlessly.
                    const saved = current ? usePlayerPrefs.getState().positions[anime.id] : undefined;
                    const seekTo =
                      saved &&
                      saved.episode === current &&
                      saved.time > 15 &&
                      saved.time < saved.duration - 30
                        ? saved.time
                        : 0;
                    if (seekTo > 0) {
                      e.currentTarget.contentWindow?.postMessage(
                        { event: "seek", time: seekTo },
                        STREAM_ORIGIN,
                      );
                    }
                  }}
                />
                {isIframeLoading && (
                  <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/90">
                    <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="size-8 animate-spin text-primary" />
                      <span>Loading episode {current}…</span>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <Notice>Unable to build a stream link for this episode.</Notice>
            )}
            {streamUrl && (
              <BorderBeam
                size={160}
                duration={14}
                borderWidth={1}
                colorFrom="#bbdbdf"
                colorTo="#96ca8e"
              />
            )}
          </div>

          {/* Controls toolbar */}
          {malId && total > 0 && (
            <Card className="gap-2.5 bg-card p-2.5 ring-border sm:p-3">
              <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
                {/* Primary row on mobile/tablet; unwraps into outer row on xl desktop */}
                <div className="flex items-center justify-between gap-2 xl:contents">
                  <div
                    role="group"
                    aria-label="Audio language"
                    className="inline-flex h-9 shrink-0 overflow-hidden rounded-lg border border-border bg-background/70 p-0.5 text-xs font-medium sm:h-8 xl:order-1"
                  >
                    {(["sub", "dub"] as StreamLang[]).map((l) => (
                      <button
                        key={l}
                        type="button"
                        aria-pressed={language === l}
                        onClick={() => setLanguage(l)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-3 uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          language === l
                            ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {l === "sub" && <Languages className="size-3.5" />}
                        {l}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 xl:order-3 xl:ml-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!prev}
                      onClick={() => prev && goTo(prev.number)}
                      className="h-9 gap-1 border-border bg-background/60 px-2.5 text-xs sm:h-8"
                    >
                      <ChevronLeft className="size-4" /> Prev
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!next}
                      onClick={() => next && goTo(next.number)}
                      className="h-9 gap-1 px-3 text-xs font-semibold sm:h-8"
                    >
                      Next <ChevronRight className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Secondary row on mobile/tablet; inline middle group on xl desktop */}
                <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center xl:order-2">
                  <ToggleChip
                    active={autoPlay}
                    onClick={() => handleDeferredToggle("autoPlay")}
                    title="Start playback automatically on next load"
                  >
                    <Play className="size-3.5" /> Auto play
                  </ToggleChip>
                  <ToggleChip
                    active={autoSkip}
                    onClick={() => handleDeferredToggle("autoSkip")}
                    title="Skip intro/outro automatically on next load"
                  >
                    <FastForward className="size-3.5" /> Auto skip
                  </ToggleChip>
                  <ToggleChip
                    active={autoNext}
                    onClick={() => toggle("autoNext")}
                    title="Go to the next episode when the current one finishes"
                  >
                    <SkipForward className="size-3.5" /> Auto next
                  </ToggleChip>
                </div>
              </div>

              {(showPrefHint || isIframeStalled) && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-[11px] text-muted-foreground">
                  <span>
                    {isIframeStalled
                      ? "Taking longer than usual to load. Try reloading or switching SUB/DUB."
                      : "Auto play & Auto skip apply on the next episode — or reload now."}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleReloadPlayer}
                    className="h-7 gap-1 px-2 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <RotateCw className="size-3" /> Reload player
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Now Playing bar */}
          {ep && (
            <Card className="gap-0 bg-card p-3 ring-border">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-dim">
                    <span>Now playing</span>
                    <span>·</span>
                    <span className="uppercase">{language}</span>
                    {total > 0 && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums">
                          {current}/{episodes[total - 1].number}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground sm:text-base">
                    <span className="text-primary tabular-nums">EP {ep.number}</span> · {ep.title}
                  </p>
                </div>
                {watched ? (
                  <Badge
                    variant="secondary"
                    className="h-7 w-fit shrink-0 gap-1 bg-watching/15 px-2.5 text-xs font-medium text-watching"
                  >
                    <Check className="size-3.5" /> Watched
                  </Badge>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => current && markWatched(current)}
                    className="h-9 w-full shrink-0 gap-1.5 border-border bg-background/60 px-3 text-xs sm:h-8 sm:w-auto"
                  >
                    <Check className="size-4" /> Mark as watched
                  </Button>
                )}
              </div>
            </Card>
          )}

          <p className="flex items-start gap-1.5 px-1 text-[11px] leading-relaxed text-dim">
            <Info className="mt-0.5 size-3 shrink-0" />
            <span>
              If an episode doesn&apos;t load, try switching between SUB and DUB. Streams are
              provided by a third-party player and aren&apos;t hosted by Kuroiru.
            </span>
          </p>

          <WatchlistButton anime={anime} />
        </div>

        {/* ── Episode list ── */}
        <aside className="min-w-0 overflow-hidden rounded-xl bg-card ring-1 ring-border lg:flex lg:max-h-[calc(100vh-7.5rem)] lg:flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
            <h2 className="text-sm font-semibold text-foreground">Episodes</h2>
            {total > 0 && (
              <span className="text-xs text-dim tabular-nums">
                {watchedCount}/{total} watched
              </span>
            )}
          </div>

          {rangeCount > 1 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-border px-3 py-2">
              {Array.from({ length: rangeCount }, (_, i) => {
                const a = episodes[i * RANGE].number;
                const b = episodes[Math.min(total, (i + 1) * RANGE) - 1].number;
                return (
                  <Button
                    key={i}
                    type="button"
                    variant="outline"
                    size="xs"
                    aria-pressed={activeRange === i}
                    onClick={() => setRangeOverride({ ep: current, idx: i })}
                    className={cn(
                      "h-7 shrink-0 px-2.5 text-xs tabular-nums",
                      activeRange === i
                        ? "border-primary/60 bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary dark:border-primary/60 dark:bg-primary/15"
                        : "border-border bg-background/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {a}–{b}
                  </Button>
                );
              })}
            </div>
          )}

          <div
            ref={listRef}
            className="thin-scroll max-h-[55vh] space-y-1 overflow-y-auto p-2 lg:max-h-none lg:flex-1"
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
                      seen && !active && "opacity-65 hover:opacity-100",
                    )}
                  >
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-secondary">
                      {e.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={e.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-sm font-medium text-dim tabular-nums">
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
                        <span className="mr-1 font-semibold text-primary tabular-nums">
                          {e.number}.
                        </span>
                        {e.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-dim">
                        {e.airdate && <span>{e.airdate}</span>}
                        {seen && (
                          <span className="inline-flex items-center gap-0.5 text-watching">
                            <Check className="size-3" aria-hidden="true" />
                            <span>Watched</span>
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <Separator />
          <div className="p-2">
            <Link
              href={`/anime/${anime.id}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "h-8 w-full justify-center text-xs text-muted-foreground hover:text-foreground",
              )}
            >
              View anime details
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground">
      <p className="max-w-sm leading-relaxed">{children}</p>
    </div>
  );
}
