"use client";

import { Check, Clock, Play, Star } from "lucide-react";
import { WATCH_STATUS_MAP, type AnimeSummary, type WatchStatus } from "@/lib/types";
import { formatLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import { AnimeLink } from "./useOpenAnime";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function AnimeCard({
  anime,
  className = "",
  priority = false,
}: {
  anime: AnimeSummary;
  className?: string;
  priority?: boolean;
}) {
  const entry = useStore((s) => (s.hydrated ? s.entries[anime.id] : undefined));
  const track = useStore((s) => s.track);
  const statusMeta = entry ? WATCH_STATUS_MAP[entry.status] : undefined;

  const quick = (status: WatchStatus) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    track(anime, { status });
  };

  const meta = [
    formatLabel(anime.format),
    anime.year,
    anime.episodes ? `${anime.episodes} ep` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={cn(
        "group relative min-w-0 transition-transform duration-200 [@media(hover:hover)]:hover:-translate-y-1",
        className,
      )}
    >
      <AnimeLink
        id={anime.id}
        className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.98]"
        title={anime.title}
      >
        <Card
          className="relative aspect-[2/3] gap-0 overflow-hidden rounded-lg bg-card py-0 ring-1 ring-border transition-all [@media(hover:hover)]:group-hover:ring-primary/70"
          style={{ backgroundColor: anime.color ?? undefined }}
        >
          {anime.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={anime.cover}
              alt={anime.title}
              loading={priority ? "eager" : "lazy"}
              className="h-full w-full rounded-none object-cover transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full bg-secondary" />
          )}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
            {anime.score ? (
              <Badge
                variant="secondary"
                className="h-5 gap-0.5 rounded-md bg-background/80 px-1.5 text-[10px] font-medium text-soft backdrop-blur-sm tabular-nums"
              >
                <Star className="size-2.5 fill-planned text-planned" />
                {(anime.score / 10).toFixed(1)}
              </Badge>
            ) : (
              <span />
            )}
            {statusMeta && (
              <Badge
                variant="default"
                className="h-5 rounded-md px-1.5 text-[9px] font-bold uppercase text-background"
                style={{ backgroundColor: statusMeta.color }}
              >
                {entry && entry.status === "CURRENT" && entry.progress > 0
                  ? `Ep ${entry.progress}`
                  : statusMeta.label}
              </Badge>
            )}
          </div>
          {anime.nextAiring && (
            <Badge
              variant="secondary"
              className="absolute bottom-1.5 left-1.5 h-5 rounded-md bg-background/85 px-1.5 text-[10px] font-medium text-watching backdrop-blur-sm"
            >
              EP {anime.nextAiring.episode} soon
            </Badge>
          )}
        </Card>
        <div className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-soft transition-colors [@media(hover:hover)]:group-hover:text-foreground">
          {anime.title}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-dim">{meta}</div>
      </AnimeLink>

      {/* quick status — pointer hover devices only so touch taps at 375px never get stuck */}
      <div className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[2/3] items-end justify-center p-1.5 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 [@media(hover:hover)]:flex [@media(hover:hover)]:group-hover:opacity-100">
        <div className="pointer-events-auto flex gap-1 rounded-lg border border-white/10 bg-background/85 p-1 shadow-lg backdrop-blur-md">
          <QuickBtn
            label="Plan to watch"
            active={entry?.status === "PLANNING"}
            onClick={quick("PLANNING")}
          >
            <Clock className="size-3.5" />
          </QuickBtn>
          <QuickBtn
            label="Watching"
            active={entry?.status === "CURRENT"}
            onClick={quick("CURRENT")}
          >
            <Play className="size-3.5" />
          </QuickBtn>
          <QuickBtn
            label="Completed"
            active={entry?.status === "COMPLETED"}
            onClick={quick("COMPLETED")}
          >
            <Check className="size-3.5" />
          </QuickBtn>
        </div>
      </div>
    </div>
  );
}

function QuickBtn({
  children,
  label,
  active,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <Button
      type="button"
      variant={active ? "default" : "ghost"}
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "rounded-md transition-transform hover:scale-105",
        active ? "bg-primary text-primary-foreground" : "text-soft hover:bg-white/15 hover:text-foreground",
      )}
    >
      <span key={String(active)} className={active ? "icon-pop" : ""}>
        {children}
      </span>
    </Button>
  );
}

export function CardSkeleton() {
  return (
    <div className="min-w-0">
      <Skeleton className="aspect-[2/3] w-full rounded-lg" />
      <Skeleton className="mt-2 h-3.5 w-4/5 rounded" />
      <Skeleton className="mt-1.5 h-2.5 w-1/2 rounded" />
    </div>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-4 sm:gap-x-3 md:grid-cols-5 lg:grid-cols-6 min-[1500px]:grid-cols-7">
      {children}
    </div>
  );
}
