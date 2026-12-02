"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Clock, Play, Star } from "lucide-react";
import { cleanEpisodeText, splitEpisodes, useAniZip, type AniZipEpisode } from "@/lib/aniZip";
import { isEpisodeReleased } from "@/lib/stream";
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
  upcoming,
}: {
  ep: AniZipEpisode;
  progress: number;
  isOpen: boolean;
  onToggle: () => void;
  watchHref?: string;
  upcoming?: boolean;
}) {
  const isNum = /^\d+$/.test(ep.episode);
  const watched = isNum && Number(ep.episode) <= progress;
  const title =
    cleanEpisodeText(ep.title?.en ?? ep.title?.["x-jat"]) ?? `Episode ${ep.episode}`;
  const text = cleanEpisodeText(ep.summary ?? ep.overview);

  const thumb = ep.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ep.image}
      alt=""
      loading="lazy"
      className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
    />
  ) : (
    <div className="grid h-full w-full place-items-center bg-secondary text-sm font-medium text-dim tabular-nums">
      {ep.episode}
    </div>
  );

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-1.5 text-sm text-soft">
          <span className="shrink-0 font-semibold text-primary tabular-nums">{ep.episode}.</span>
          <span className="truncate font-medium">{title}</span>
        </div>
        {text && (
          <ChevronDown
            className={cn(
              "mt-0.5 size-4 shrink-0 text-dim transition-transform duration-200",
              isOpen && "rotate-180 text-primary",
            )}
            aria-hidden="true"
          />
        )}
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
        {upcoming && (
          <Badge
            variant="secondary"
            className="h-4 bg-secondary px-1.5 text-[10px] font-medium text-muted-foreground"
          >
            Upcoming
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
    </>
  );

  return (
    <Card
      className={cn(
        "flex-row items-start gap-2.5 bg-card p-2 ring-border transition-colors hover:ring-primary/60 sm:gap-3 sm:p-2.5",
        watched && "opacity-65 hover:opacity-100",
      )}
    >
      {watchHref ? (
        <Link
          href={watchHref}
          aria-label={`Watch episode ${ep.episode}: ${title}`}
          title={`Watch episode ${ep.episode}`}
          className="group/thumb relative h-14 w-24 shrink-0 overflow-hidden rounded-md bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-[72px] sm:w-32"
        >
          {thumb}
          <span className="absolute inset-0 grid place-items-center bg-black/25 transition-colors group-hover/thumb:bg-black/45">
            <span className="grid size-7 place-items-center rounded-full bg-black/70 text-primary ring-1 ring-white/20 backdrop-blur-xs transition-all group-hover/thumb:scale-110 group-hover/thumb:bg-primary group-hover/thumb:text-primary-foreground">
              <Play className="size-3.5 translate-x-[0.5px] fill-current" />
            </span>
          </span>
        </Link>
      ) : (
        <div className="h-14 w-24 shrink-0 overflow-hidden rounded-md bg-secondary sm:h-[72px] sm:w-32">
          {thumb}
        </div>
      )}

      {text ? (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="min-w-0 flex-1 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {body}
        </button>
      ) : (
        <div className="min-w-0 flex-1">{body}</div>
      )}
    </Card>
  );
}

export default function TabEpisodes({
  anilistId,
  progress = 0,
  releasedCount = null,
  canWatch = true,
}: {
  anilistId: number;
  progress?: number;
  releasedCount?: number | null;
  canWatch?: boolean;
}) {
  const { data, loading } = useAniZip(anilistId);
  const [open, setOpen] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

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

  const isUpcoming = (ep: AniZipEpisode) => {
    const num = /^\d+$/.test(ep.episode) ? Number(ep.episode) : null;
    if (num !== null && releasedCount !== null && num > releasedCount) return true;
    return !isEpisodeReleased(ep.airDateUtc, now);
  };

  const watchHrefFor = (ep: AniZipEpisode) => {
    if (!canWatch || !/^\d+$/.test(ep.episode) || isUpcoming(ep)) return undefined;
    return `/watch/${anilistId}?ep=${ep.episode}`;
  };

  const toggle = (ep: string) => setOpen((cur) => (cur === ep ? null : ep));

  return (
    <div className="space-y-2">
      {main.map((e, idx) => {
        const upcoming = isUpcoming(e);
        const row = (
          <EpisodeRow
            ep={e}
            progress={progress}
            isOpen={open === e.episode}
            onToggle={() => toggle(e.episode)}
            watchHref={watchHrefFor(e)}
            upcoming={upcoming}
          />
        );
        return idx < 12 ? (
          <BlurFade key={e.episode} duration={0.25} delay={idx * 0.025} offset={6} blur="4px">
            {row}
          </BlurFade>
        ) : (
          <div key={e.episode}>{row}</div>
        );
      })}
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
