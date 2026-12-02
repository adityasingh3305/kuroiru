"use client";

import { useEffect, useState } from "react";
import { Music2, Play, Video, Headphones } from "lucide-react";
import type { AnimeTheme } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BorderBeam } from "@/components/ui/border-beam";
import { cn } from "@/lib/utils";

type ThemesLoad =
  | { animeId: number; status: "error" }
  | { animeId: number; status: "empty" }
  | { animeId: number; status: "ready"; themes: AnimeTheme[] };

type PlayerState =
  | { animeId: number; status: "idle" }
  | { animeId: number; status: "playing" | "error"; theme: AnimeTheme; audioOnly: boolean };

export default function TabMusic({ animeId }: { animeId: number }) {
  const [loaded, setLoaded] = useState<ThemesLoad | null>(null);
  const [playerState, setPlayerState] = useState<PlayerState>({ animeId, status: "idle" });

  useEffect(() => {
    const ctrl = new AbortController();

    fetch(`/api/themes/${animeId}`, { signal: ctrl.signal })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error("AnimeThemes unavailable");
        if (Array.isArray(d.themes) && d.themes.length > 0) {
          setLoaded({ animeId, status: "ready", themes: d.themes });
        } else {
          setLoaded({ animeId, status: "empty" });
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setLoaded({ animeId, status: "error" });
        }
      });
    return () => ctrl.abort();
  }, [animeId]);

  const load = loaded?.animeId === animeId ? loaded : { status: "loading" as const };
  const player = playerState.animeId === animeId ? playerState : { animeId, status: "idle" as const };

  const playingTheme = player.status !== "idle" ? player.theme : null;
  const isAudioOnly = player.status !== "idle" && player.audioOnly;

  const video = playingTheme
    ? [...playingTheme.videos].sort(
        (a, b) =>
          Number(a.tags.includes("Lyrics")) - Number(b.tags.includes("Lyrics")) ||
          (b.resolution ?? 0) - (a.resolution ?? 0),
      )[0]
    : undefined;
  const isAudio = isAudioOnly && !!video?.audio;
  const src = video ? (isAudio ? video.audio : video.link) : null;

  if (load.status === "loading") {
    return (
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (load.status === "error" || load.status === "empty") {
    return (
      <Card className="bg-card py-0 ring-border">
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          <Music2 className="mx-auto mb-2 size-6 text-dim" />
          {load.status === "error"
            ? "Couldn't reach AnimeThemes right now. Try again later."
            : "No openings or endings found on AnimeThemes for this title."}
        </CardContent>
      </Card>
    );
  }

  const themes = load.themes;
  const ops = themes.filter((t) => t.type === "OP");
  const eds = themes.filter((t) => t.type === "ED");
  const other = themes.filter((t) => t.type !== "OP" && t.type !== "ED");

  const renderList = (title: string, items: AnimeTheme[]) =>
    items.length === 0 ? null : (
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">{title}</h3>
        <ul className="space-y-2">
          {items.map((t) => {
            const active = playingTheme?.id === t.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() =>
                    setPlayerState({ animeId, status: "playing", theme: t, audioOnly: false })
                  }
                  disabled={t.videos.length === 0}
                  className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40 active:scale-[0.99]"
                >
                  <Card
                    className={cn(
                      "flex-row items-center gap-3 p-3 transition-colors",
                      active
                        ? "bg-primary/10 ring-primary/70"
                        : "bg-card ring-border hover:bg-secondary/70 hover:ring-primary/40",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-soft",
                      )}
                    >
                      <Play className="ml-0.5 size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {t.title}
                      </span>
                      <span className="block truncate text-xs text-dim">
                        {t.artists.length ? t.artists.join(", ") : "Unknown artist"}
                        {t.episodes ? ` · eps ${t.episodes}` : ""}
                      </span>
                    </span>
                    <Badge
                      variant="secondary"
                      className="h-5.5 shrink-0 rounded-md bg-secondary px-2 text-xs font-bold text-primary"
                    >
                      {t.slug}
                    </Badge>
                  </Card>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <div className="space-y-5">
      {playingTheme && src && (
        <Card className="relative gap-0 overflow-hidden bg-black py-0 ring-border">
          <video
            key={src}
            src={src}
            controls
            autoPlay
            playsInline
            onError={() => {
              setPlayerState((prev) =>
                prev.animeId === animeId && prev.status !== "idle"
                  ? {
                      animeId,
                      status: "error",
                      theme: prev.theme,
                      audioOnly: prev.audioOnly,
                    }
                  : prev,
              );
            }}
            className={isAudio ? "h-14 w-full" : "aspect-video w-full"}
          />
          <div className="flex items-center justify-between gap-2 bg-card px-3 py-2 text-xs">
            <span className="min-w-0 flex-1 truncate font-medium text-soft">
              {playingTheme.slug} — {playingTheme.title}
            </span>
            {video?.audio && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => {
                  setPlayerState((prev) =>
                    prev.animeId === animeId && prev.status !== "idle"
                      ? {
                          animeId,
                          status: "playing",
                          theme: prev.theme,
                          audioOnly: !prev.audioOnly,
                        }
                      : prev,
                  );
                }}
                className="shrink-0 gap-1.5 border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
              >
                {isAudio ? <Video className="size-3" /> : <Headphones className="size-3" />}
                {isAudio ? "Show video" : "Audio only"}
              </Button>
            )}
          </div>
          {player.status === "error" && (
            <div className="bg-dropped/15 px-3 py-2 text-xs text-dropped">
              This file couldn&apos;t be played. Try another theme or toggle audio-only.
            </div>
          )}
          <BorderBeam size={140} duration={10} colorFrom="#bbdbdf" colorTo="#ffd0ad" />
        </Card>
      )}
      {renderList("Openings", ops)}
      {renderList("Endings", eds)}
      {renderList("Other", other)}
      <p className="text-[11px] text-dim">Media provided by AnimeThemes.moe</p>
    </div>
  );
}
