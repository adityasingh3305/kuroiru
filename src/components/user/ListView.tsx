"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Minus, Plus, Star, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  WATCH_STATUSES,
  WATCH_STATUS_MAP,
  type WatchEntry,
  type WatchStatus,
} from "@/lib/types";
import { formatLabel } from "@/lib/format";
import { AnimeLink } from "../anime/useOpenAnime";
import ConfirmDialog from "./ConfirmDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

const ALL_TABS = [{ value: "ALL" as const, label: "All", color: "#ffffff" }, ...WATCH_STATUSES];

export default function ListView() {
  const hydrated = useStore((s) => s.hydrated);
  const entries = useStore((s) => s.entries);
  const track = useStore((s) => s.track);
  const remove = useStore((s) => s.remove);
  const [tab, setTab] = useState<WatchStatus | "ALL">("ALL");
  const [removing, setRemoving] = useState<WatchEntry | null>(null);

  const all = useMemo(
    () => Object.values(entries).sort((a, b) => a.title.localeCompare(b.title)),
    [entries],
  );

  const statusCounts = useMemo(() => {
    const map: Record<WatchStatus, number> = {
      CURRENT: 0,
      REPEATING: 0,
      PLANNING: 0,
      COMPLETED: 0,
      PAUSED: 0,
      DROPPED: 0,
    };
    for (const e of all) map[e.status] = (map[e.status] ?? 0) + 1;
    return map;
  }, [all]);

  const visibleTabs = useMemo(
    () => ALL_TABS.filter((s) => s.value === "ALL" || !hydrated || statusCounts[s.value] > 0),
    [statusCounts, hydrated],
  );

  const shown = tab === "ALL" ? all : all.filter((e) => e.status === tab);

  useEffect(() => {
    if (hydrated && tab !== "ALL" && statusCounts[tab] === 0) {
      setTab("ALL");
    }
  }, [hydrated, tab, statusCounts]);

  return (
    <div>
      <div className="mb-4 flex items-center gap-2.5">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">My list</h1>
        {hydrated && all.length > 0 && (
          <Badge variant="secondary" className="h-6 bg-card px-2 text-xs text-muted-foreground ring-1 ring-border">
            <NumberTicker
              value={all.length}
              className="font-semibold tracking-normal text-primary dark:text-primary"
            />
          </Badge>
        )}
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as WatchStatus | "ALL")}
        className="gap-5"
      >
        <TabsList
          aria-label="Watchlist status filter"
          className="no-scrollbar -mx-3 flex w-auto max-w-none justify-start gap-2 overflow-x-auto rounded-none bg-transparent px-3 py-1 group-data-horizontal/tabs:h-auto sm:mx-0 sm:px-0"
        >
          {visibleTabs.map((s) => {
            const active = tab === s.value;
            const count = hydrated ? (s.value === "ALL" ? all.length : statusCounts[s.value]) : 0;
            return (
              <TabsTrigger
                key={s.value}
                value={s.value}
                className={cn(
                  "h-9 flex-none shrink-0 gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-all active:scale-95",
                  active
                    ? "border-transparent data-active:border-transparent dark:data-active:border-transparent"
                    : "border-border bg-card text-muted-foreground hover:border-muted-foreground/60 hover:text-foreground",
                )}
                style={active ? { backgroundColor: s.color, color: "#151515" } : undefined}
              >
                <span>{s.label}</span>
                <span className={cn("text-xs tabular-nums", active ? "opacity-70" : "text-dim")}>
                  {count}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={tab}>
          {!hydrated ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-28 w-full rounded-xl" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <Card className="border-dashed bg-card py-0 ring-border">
              <CardContent className="flex flex-col items-center px-6 py-14 text-center">
                <div className="grid size-12 place-items-center rounded-full bg-secondary text-primary">
                  <Bookmark className="size-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-foreground">Nothing here yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Track anime from the catalog to build your watchlist.
                </p>
                <Link
                  href="/search"
                  className={cn(
                    buttonVariants({ variant: "default", size: "lg" }),
                    "mt-5 px-5 font-semibold",
                  )}
                >
                  Browse anime
                </Link>
              </CardContent>
            </Card>
          ) : (
            <ul className="grid gap-3 lg:grid-cols-2 min-[1500px]:grid-cols-3">
              {shown.map((e, idx) => {
                const meta = WATCH_STATUS_MAP[e.status];
                const anime = {
                  id: e.animeId,
                  title: e.title,
                  cover: e.cover,
                  format: e.format,
                  episodes: e.episodes,
                };
                const pct = e.episodes ? Math.min(100, Math.round((e.progress / e.episodes) * 100)) : 0;
                return (
                  <li key={e.animeId} className="min-w-0">
                    <BlurFade duration={0.22} delay={Math.min(idx * 0.025, 0.2)} offset={6} blur="3px">
                      <Card className="flex-row gap-3 bg-card p-3 ring-border transition-colors hover:ring-primary/50">
                        <AnimeLink id={e.animeId} className="shrink-0">
                          {e.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={e.cover}
                              alt=""
                              loading="lazy"
                              className="h-24 w-16 rounded-md object-cover"
                            />
                          ) : (
                            <div className="h-24 w-16 rounded-md bg-secondary" />
                          )}
                        </AnimeLink>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <AnimeLink
                            id={e.animeId}
                            className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors hover:text-primary"
                          >
                            {e.title}
                          </AnimeLink>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-dim">
                            <span className="font-medium" style={{ color: meta.color }}>
                              {meta.label}
                            </span>
                            {e.format && <span>· {formatLabel(e.format)}</span>}
                            {e.score > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-planned tabular-nums">
                                · <Star className="size-3 fill-planned text-planned" /> {e.score}
                              </span>
                            )}
                          </div>
                          <div className="mt-auto flex items-center gap-1.5 pt-2.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label="Decrease episode"
                              disabled={e.progress <= 0}
                              onClick={() => {
                                if (e.progress <= 0) return;
                                track(anime, { progress: e.progress - 1 });
                              }}
                              className="size-8 border-border bg-secondary text-muted-foreground hover:border-primary/60 hover:text-foreground"
                            >
                              <Minus className="size-3.5" />
                            </Button>
                            <span className="min-w-[58px] text-center text-xs tabular-nums">
                              <span key={e.progress} className="icon-pop font-semibold text-foreground">
                                {e.progress}
                              </span>{" "}
                              <span className="text-dim">/ {e.episodes ?? "?"}</span>
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label="Increase episode"
                              disabled={!!e.episodes && e.progress >= e.episodes}
                              onClick={() => {
                                if (e.episodes && e.progress >= e.episodes) return;
                                track(anime, { progress: e.progress + 1 });
                              }}
                              className="size-8 border-border bg-secondary text-muted-foreground hover:border-primary/60 hover:text-foreground"
                            >
                              <Plus className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Remove from list"
                              title="Remove from list"
                              onClick={() => setRemoving(e)}
                              className="ml-auto size-8 text-dim hover:bg-dropped/10 hover:text-dropped"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                          {e.episodes ? (
                            <Progress
                              value={pct}
                              aria-label="Episode progress"
                              className="mt-2 gap-0 [&_[data-slot=progress-indicator]]:bg-[var(--progress-color)] [&_[data-slot=progress-track]]:h-1 [&_[data-slot=progress-track]]:bg-border"
                              style={{ "--progress-color": meta.color } as React.CSSProperties}
                            />
                          ) : null}
                        </div>
                      </Card>
                    </BlurFade>
                  </li>
                );
              })}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={!!removing}
        title="Remove from list"
        message={removing ? `"${removing.title}" will be removed from your watchlist.` : ""}
        confirmLabel="Remove"
        confirmVariant="danger"
        onConfirm={() => {
          if (removing) remove(removing.animeId);
          setRemoving(null);
        }}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
