"use client";

import { useEffect, useMemo, useState } from "react";
import type { ScheduleItem } from "@/lib/types";
import { useStore } from "@/lib/store";
import { AnimeLink } from "../anime/useOpenAnime";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default function AiringCalendar({ schedule }: { schedule: ScheduleItem[] }) {
  const [day, setDay] = useState("0");
  const [onlyMine, setOnlyMine] = useState(false);
  const [now, setNow] = useState(0);
  const entries = useStore((s) => s.entries);
  const hydrated = useStore((s) => s.hydrated);

  useEffect(() => {
    const init = setTimeout(() => setNow(Date.now()), 0);
    const iv = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(init);
      clearInterval(iv);
    };
  }, []);

  const todayKey = now > 0 ? dayKey(new Date(now)) : "";

  const days = useMemo(() => {
    if (!todayKey) return [];
    const [y, m, d] = todayKey.split("-").map(Number);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(y, m, d + i);
      return { key: dayKey(date), date };
    });
  }, [todayKey]);

  const byDay = useMemo(() => {
    const m = new Map<string, ScheduleItem[]>();
    for (const s of schedule) {
      const k = dayKey(new Date(s.airingAt * 1000));
      const arr = m.get(k);
      if (arr) arr.push(s);
      else m.set(k, [s]);
    }
    return m;
  }, [schedule]);

  const dayIdx = Number(day);

  const visibleItems = useMemo(() => {
    let items = days[dayIdx] ? (byDay.get(days[dayIdx].key) ?? []) : [];
    if (onlyMine && hydrated) items = items.filter((s) => entries[s.anime.id]);
    return items;
  }, [days, dayIdx, onlyMine, byDay, hydrated, entries]);

  return (
    <section className="mt-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold tracking-tight sm:text-xl">Airing schedule</h2>
        <Label
          htmlFor="schedule-only-mine"
          className="cursor-pointer gap-2 text-xs text-muted-foreground sm:text-sm"
        >
          <Checkbox
            id="schedule-only-mine"
            checked={onlyMine}
            onCheckedChange={(checked) => setOnlyMine(Boolean(checked))}
          />
          Only my list
        </Label>
      </div>

      {days.length === 0 ? (
        <div>
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} className="h-14 w-[76px] shrink-0 rounded-lg" />
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[1500px]:grid-cols-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        </div>
      ) : (
        <Tabs value={day} onValueChange={(v) => setDay(String(v))} className="gap-4">
          <TabsList className="no-scrollbar -mx-3 flex w-auto max-w-none justify-start gap-2 overflow-x-auto rounded-none bg-transparent px-3 py-1 group-data-horizontal/tabs:h-auto sm:mx-0 sm:px-0">
            {days.map((d, i) => {
              const count = byDay.get(d.key)?.length ?? 0;
              const val = String(i);
              return (
                <TabsTrigger
                  key={d.key}
                  value={val}
                  className={cn(
                    "h-14 min-w-[78px] flex-none shrink-0 flex-col gap-0.5 rounded-lg border border-border bg-card px-3 py-2 text-soft transition-all active:scale-95",
                    "hover:border-muted-foreground/60 hover:text-foreground",
                    "data-active:border-primary data-active:bg-primary data-active:text-primary-foreground dark:data-active:border-primary dark:data-active:bg-primary dark:data-active:text-primary-foreground",
                  )}
                >
                  <span className="text-[11px] font-bold uppercase leading-none">
                    {i === 0 ? "Today" : d.date.toLocaleDateString([], { weekday: "short" })}
                  </span>
                  <span className="text-[11px] opacity-75">
                    {d.date.toLocaleDateString([], { month: "short", day: "numeric" })} · {count}
                  </span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {days.map((d, i) => (
            <TabsContent key={d.key} value={String(i)}>
              {schedule.length === 0 ? (
                <Card className="bg-card py-0 ring-border">
                  <CardContent className="p-6 text-center text-sm text-muted-foreground">
                    The airing schedule is unavailable right now.
                  </CardContent>
                </Card>
              ) : visibleItems.length === 0 ? (
                <Card className="bg-card py-0 ring-border">
                  <CardContent className="p-6 text-center text-sm text-muted-foreground">
                    {onlyMine
                      ? "Nothing from your list airs this day."
                      : "Nothing scheduled for this day."}
                  </CardContent>
                </Card>
              ) : (
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 min-[1500px]:grid-cols-4">
                  {visibleItems.map((s) => {
                    const mine = hydrated ? entries[s.anime.id] : undefined;
                    const aired = s.airingAt * 1000 < now;
                    return (
                      <li key={`${s.anime.id}-${s.episode}`} className="min-w-0">
                        <AnimeLink id={s.anime.id} className="block">
                          <Card
                            className={cn(
                              "flex-row items-center gap-3 bg-card p-2 transition-colors hover:ring-primary/70 active:scale-[0.99]",
                              mine ? "ring-watching/50" : "ring-border",
                              aired && "opacity-60",
                            )}
                          >
                            {s.anime.cover ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={s.anime.cover}
                                alt=""
                                loading="lazy"
                                className="h-16 w-11 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <div className="h-16 w-11 shrink-0 rounded-md bg-secondary" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="line-clamp-2 text-sm font-medium leading-snug text-soft">
                                {s.anime.title}
                              </div>
                              <div className="mt-0.5 text-xs text-dim">Episode {s.episode}</div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                              <span className="text-sm font-semibold tabular-nums text-primary">
                                {new Date(s.airingAt * 1000).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                              {mine && (
                                <Badge
                                  variant="secondary"
                                  className="h-4 bg-watching/15 px-1.5 text-[10px] text-watching"
                                >
                                  In list
                                </Badge>
                              )}
                            </div>
                          </Card>
                        </AnimeLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </section>
  );
}
