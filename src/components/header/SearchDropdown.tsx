"use client";

import { Search, Star } from "lucide-react";
import type { AnimeSummary } from "@/lib/types";
import { formatLabel } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type SearchPhase = "idle" | "debouncing" | "fetching" | "done" | "error";

export default function SearchDropdown({
  query,
  results,
  phase,
  active,
  onPick,
  onAll,
  onHover,
}: {
  query: string;
  results: AnimeSummary[];
  phase: SearchPhase;
  active: number;
  onPick: (a: AnimeSummary) => void;
  onAll: () => void;
  onHover: (i: number) => void;
}) {
  return (
    <Card
      id="search-results-listbox"
      role="listbox"
      className="animate-in fade-in-0 zoom-in-95 absolute -left-9 -right-12 top-full z-50 mt-2 gap-0 overflow-hidden bg-popover py-0 shadow-2xl ring-1 ring-border duration-150 sm:left-0 sm:right-0"
    >
      {(phase === "fetching" || phase === "debouncing") && results.length === 0 && (
        <div className="space-y-2 p-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-md" />
          ))}
        </div>
      )}
      {phase === "done" && results.length === 0 && (
        <div className="p-4 text-sm text-muted-foreground">No results for “{query}”</div>
      )}
      {phase === "error" && (
        <div className="p-4 text-sm text-dropped">Could not load search results.</div>
      )}
      {results.map((a, i) => (
        <button
          type="button"
          key={a.id}
          id={`search-opt-${a.id}`}
          role="option"
          aria-selected={i === active}
          onMouseEnter={() => onHover(i)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onPick(a)}
          className={cn(
            "flex w-full items-center gap-3 px-3 py-2 text-left transition-colors active:bg-accent/80",
            i === active ? "bg-accent" : "hover:bg-accent/60",
          )}
        >
          {a.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.cover} alt="" className="h-12 w-8 shrink-0 rounded object-cover" />
          ) : (
            <div className="h-12 w-8 shrink-0 rounded bg-secondary" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-foreground">{a.title}</span>
            <span className="block truncate text-xs text-dim">
              {[formatLabel(a.format), a.year, a.episodes ? `${a.episodes} ep` : null]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </span>
          {a.score ? (
            <Badge
              variant="secondary"
              className="shrink-0 gap-0.5 bg-background/80 px-1.5 text-[11px] font-medium text-planned tabular-nums"
            >
              <Star className="size-2.5 fill-planned text-planned" />
              {(a.score / 10).toFixed(1)}
            </Badge>
          ) : null}
        </button>
      ))}
      {query.trim() && (
        <>
          <Separator />
          <button
            type="button"
            id="search-opt-all"
            role="option"
            aria-selected={active === results.length}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onAll}
            onMouseEnter={() => onHover(results.length)}
            className={cn(
              "flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-medium text-primary transition-colors active:bg-accent/80",
              active === results.length ? "bg-accent" : "hover:bg-accent/60",
            )}
          >
            <Search className="size-3.5 shrink-0" />
            <span className="truncate">See all results for “{query}”</span>
          </button>
        </>
      )}
    </Card>
  );
}
