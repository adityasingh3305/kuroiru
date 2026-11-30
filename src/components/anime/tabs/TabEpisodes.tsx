"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Play, Star } from "lucide-react";
import { cleanEpisodeText, splitEpisodes, useAniZip, type AniZipEpisode } from "@/lib/aniZip";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/ui/blur-fade";
import { cn } from "@/lib/utils";

function EpisodeRow({
  ep,
  progress,
  isOpen,
  onToggle,
  watchHref,
}: {
  ep: AniZipEpisode;
  progress: number;
  isOpen: boolean;
  onToggle: () => void;
  watchHref?: string;
}) {
  const isNum = /^\d+$/.test(ep.episode);
  const watched = isNum && Number(ep.episode) <= progress;
  const title =
    cleanEpisodeText(ep.title?.en ?? ep.title?.["x-jat"]) ?? `Episode ${ep.episode}`;
  const text = cleanEpisodeText(ep.summary ?? ep.overview);

  return (
    <div className="relative">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={text ? isOpen : undefined}
      className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.99]"
    >
      <Card
        className={cn(
          "flex-row items-start gap-2.5 bg-card p-2 ring-border transition-colors hover:ring-primary/70 sm:gap-3 sm:p-2.5",
          watched && "opacity-60",
        )}
      >
        {ep.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ep.image}
            alt=""
            loading="lazy"
            className="h-14 w-24 shrink-0 rounded-md object-cover sm:h-[72px] sm:w-32"
          />
        ) : (
          <div className="grid h-14 w-24 shrink-0 place-items-center rounded-md bg-secondary text-sm font-medium text-dim sm:h-[72px] sm:w-32">
            {ep.episode}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 text-sm text-soft">
            <span className="shrink-0 font-semibold text-primary tabular-nums">{ep.episode}.</span>
            <span className="truncate font-medium">{title}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-dim sm:text-xs">
            {ep.airdate && <span>{ep.airdate}</span>}
            {ep.runtime ?? ep.length ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" /> {ep.runtime ?? ep.length}m
              </span>
            ) : null}
            {ep.rating && (
              <span className="inline-flex items-center gap-1 text-planned tabular-nums">
                <Star className="size-3 fill-planned text-planned" /> {ep.rating}
              </span>
            )}
            {watched && (
              <Badge
                variant="secondary"
                className="h-4 bg-watching/15 px-1.5 text-[10px] font-medium text-watching"
              >
                Watched
              </Badge>
            )}
          </div>
          {text && (
            <p
              className={cn(
                "mt-1 text-xs leading-relaxed text-muted-foreground",
                !isOpen && "line-clamp-2",
              )}
            >
              {text}
            </p>
          )}
        </div>
      </Card>
    </button>
    {watchHref && (
      <Link
        href={watchHref}
        aria-label={`Watch episode ${ep.episode}`}
        title={`Watch episode ${ep.episode}`}
        className="group/play absolute left-2 top-2 grid h-14 w-24 place-items-center rounded-md bg-black/30 text-white outline-none transition-colors hover:bg-black/55 focus-visible:ring-2 focus-visible:ring-primary sm:left-2.5 sm:top-2.5 sm:h-[72px] sm:w-32"
      >
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover/play:scale-110">
          <Play className="size-4 fill-current" />
        </span>
      </Link>
    )}
    </div>
  );
}

export default function TabEpisodes({
  anilistId,
  progress = 0,
}: {
  anilistId: number;
  progress?: number;
}) {
  const { data, loading } = useAniZip(anilistId);
  const [open, setOpen] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[74px] w-full rounded-xl sm:h-[92px]" />
        ))}
      </div>
    );
  }

  const { main, specials } = data?.episodes ? splitEpisodes(data) : { main: [], specials: [] };

  if (main.length === 0 && specials.length === 0) {
    return <p className="py-10 text-center text-sm text-dim">No episode data available.</p>;
  }

  const watchHref = (ep: string) =>
    /^\d+$/.test(ep) ? `/watch/${anilistId}?ep=${ep}` : undefined;
  const toggle = (ep: string) => setOpen((cur) => (cur === ep ? null : ep));

  return (
    <div className="space-y-2">
      {main.map((e, idx) =>
        idx < 12 ? (
          <BlurFade key={e.episode} duration={0.25} delay={idx * 0.025} offset={6} blur="4px">
            <EpisodeRow
              ep={e}
              progress={progress}
              isOpen={open === e.episode}
              onToggle={() => toggle(e.episode)}
              watchHref={watchHref(e.episode)}
            />
          </BlurFade>
        ) : (
          <EpisodeRow
            key={e.episode}
            ep={e}
            progress={progress}
            isOpen={open === e.episode}
            onToggle={() => toggle(e.episode)}
            watchHref={watchHref(e.episode)}
          />
        ),
      )}
      {specials.length > 0 && (
        <>
          <h4 className="pt-3 text-xs font-semibold uppercase tracking-wide text-dim">Specials</h4>
          {specials.map((e) => (
            <EpisodeRow
              key={e.episode}
              ep={e}
              progress={progress}
              isOpen={open === e.episode}
              onToggle={() => toggle(e.episode)}
            />
          ))}
        </>
      )}
    </div>
  );
}
