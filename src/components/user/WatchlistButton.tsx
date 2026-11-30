"use client";

import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  WATCH_STATUSES,
  WATCH_STATUS_MAP,
  type AnimeSummary,
  type WatchStatus,
} from "@/lib/types";
import { useStore } from "@/lib/store";
import ConfirmDialog from "./ConfirmDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const UNSET_STATUS = "__ADD__";

export default function WatchlistButton({ anime }: { anime: AnimeSummary }) {
  const entry = useStore((s) => (s.hydrated ? s.entries[anime.id] : undefined));
  const hydrated = useStore((s) => s.hydrated);
  const track = useStore((s) => s.track);
  const remove = useStore((s) => s.remove);
  const synced = useStore((s) => !!s.anilistToken);
  const syncError = useStore((s) => s.lastSyncError);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);

  const meta = entry ? WATCH_STATUS_MAP[entry.status] : undefined;
  const total = anime.episodes;

  if (!hydrated) return <Skeleton className="h-24 w-full rounded-xl" />;

  const pct = entry && total ? Math.min(100, Math.round((entry.progress / total) * 100)) : 0;

  return (
    <Card className="bg-card py-0 ring-border">
      <CardContent className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Select
            value={entry?.status ?? UNSET_STATUS}
            onValueChange={(next) => {
              if (!next || next === UNSET_STATUS) return;
              track(anime, { status: next as WatchStatus });
            }}
          >
            <SelectTrigger
              aria-label="Watch status"
              className="h-10 data-[size=default]:h-10 w-full rounded-lg border bg-secondary px-3 text-sm font-medium dark:bg-secondary dark:hover:bg-secondary/90 sm:w-auto sm:min-w-[160px]"
              style={{ borderColor: meta?.color ?? "#333333", color: meta?.color ?? "#ffffff" }}
            >
              <SelectValue>{meta ? meta.label : "+ Add to list"}</SelectValue>
            </SelectTrigger>
            <SelectContent className="border-border bg-popover ring-border">
              {!entry && (
                <SelectItem value={UNSET_STATUS} disabled>
                  + Add to list
                </SelectItem>
              )}
              {WATCH_STATUSES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {entry && (
            <div className="flex flex-1 items-center gap-2">
              <div className="flex h-10 min-w-0 flex-1 items-center justify-between rounded-lg border border-border bg-secondary sm:flex-none">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Decrease episode"
                  disabled={entry.progress <= 0}
                  onClick={() => {
                    if (entry.progress <= 0) return;
                    track(anime, { progress: entry.progress - 1 });
                  }}
                  className="h-full w-8 shrink-0 rounded-none rounded-l-lg text-muted-foreground hover:bg-white/10 hover:text-foreground sm:w-9"
                >
                  <Minus className="size-3.5" />
                </Button>
                <div className="min-w-[52px] px-1 text-center text-sm tabular-nums sm:min-w-[64px] sm:px-1.5">
                  <span key={entry.progress} className="icon-pop font-medium text-foreground">
                    {entry.progress}
                  </span>
                  <span className="text-dim"> / {total ?? "?"}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Increase episode"
                  disabled={!!total && entry.progress >= total}
                  onClick={() => {
                    if (total && entry.progress >= total) return;
                    track(anime, { progress: entry.progress + 1 });
                  }}
                  className="h-full w-8 shrink-0 rounded-none rounded-r-lg text-muted-foreground hover:bg-white/10 hover:text-foreground sm:w-9"
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>

              <Select
                value={String(entry.score)}
                onValueChange={(next) => {
                  if (next !== null) track(anime, { score: Number(next) });
                }}
              >
                <SelectTrigger
                  aria-label="Score"
                  className="h-10 data-[size=default]:h-10 w-[96px] shrink-0 rounded-lg border-border bg-secondary px-2.5 text-sm text-foreground dark:bg-secondary dark:hover:bg-secondary/90 sm:w-[112px] sm:px-3"
                >
                  <SelectValue>{entry.score > 0 ? `${entry.score} / 10` : "Score: –"}</SelectValue>
                </SelectTrigger>
                <SelectContent className="border-border bg-popover ring-border">
                  <SelectItem value="0">Score: –</SelectItem>
                  {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} / 10
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => setShowRemoveDialog(true)}
                aria-label="Remove from list"
                title="Remove from list"
                className="h-10 data-[size=default]:h-10 w-10 shrink-0 border-border bg-background text-muted-foreground hover:border-dropped hover:bg-dropped/10 hover:text-dropped sm:ml-auto"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          )}
        </div>

        {entry && total ? (
          <Progress
            value={pct}
            aria-label="Episode progress"
            className="mt-3 gap-0 [&_[data-slot=progress-indicator]]:bg-[var(--progress-color)] [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-border"
            style={{ "--progress-color": meta?.color ?? "#bbdbdf" } as React.CSSProperties}
          />
        ) : null}

        <p className={cn("mt-2 text-[11px]", syncError ? "text-dropped" : "text-dim")}>
          {syncError
            ? `Saved locally · AniList sync error: ${syncError}`
            : synced
              ? "Saved locally · syncing to AniList"
              : "Saved locally — connect AniList to sync"}
        </p>

        <ConfirmDialog
          open={showRemoveDialog}
          title="Remove from list"
          message={`"${anime.title}" will be removed from your watchlist.`}
          confirmLabel="Remove"
          confirmVariant="danger"
          onConfirm={() => {
            remove(anime.id);
            setShowRemoveDialog(false);
          }}
          onCancel={() => setShowRemoveDialog(false)}
        />
      </CardContent>
    </Card>
  );
}
