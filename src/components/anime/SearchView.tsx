"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { AIR_STATUSES, FORMATS, GENRES, SEASONS, SORTS, type AnimeSummary } from "@/lib/types";
import { titleCase, formatLabel } from "@/lib/format";
import AnimeCard, { CardGrid, CardSkeleton } from "./AnimeCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

const FILTER_KEYS = ["genre", "year", "season", "format", "status", "sort"] as const;
const ANY_VALUE = "__ALL__";

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const currentLabel = value
    ? (options.find((o) => o.value === value)?.label ?? value)
    : "Any";

  return (
    <div className="min-w-0 space-y-1.5">
      <Label
        htmlFor={id}
        className="text-[11px] font-medium uppercase tracking-wide text-dim"
      >
        {label}
      </Label>
      <Select
        value={value || ANY_VALUE}
        onValueChange={(next) => onChange(!next || next === ANY_VALUE ? "" : String(next))}
      >
        <SelectTrigger
          id={id}
          className={cn(
            "h-10 data-[size=default]:h-10 w-full rounded-lg border px-3 text-sm transition-colors",
            value
              ? "border-primary/60 bg-primary/10 text-foreground dark:bg-primary/10 dark:hover:bg-primary/15"
              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-soft dark:bg-card dark:hover:bg-card",
          )}
        >
          <SelectValue>{currentLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72 border-border bg-popover ring-border">
          <SelectItem value={ANY_VALUE} className="text-muted-foreground">
            Any
          </SelectItem>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function SearchView() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const q = sp.get("q") ?? "";
  const genre = sp.get("genre") ?? "";
  const year = sp.get("year") ?? "";
  const season = sp.get("season") ?? "";
  const format = sp.get("format") ?? "";
  const status = sp.get("status") ?? "";
  const sort = sp.get("sort") ?? "";

  const filterParams = useMemo(() => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (genre) u.set("genre", genre);
    if (year) u.set("year", year);
    if (season) u.set("season", season);
    if (format) u.set("format", format);
    if (status) u.set("status", status);
    if (sort) u.set("sort", sort);
    return u.toString();
  }, [q, genre, year, season, format, status, sort]);

  const [text, setText] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    if (q !== text.trim()) setText(q);
  }

  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<AnimeSummary[]>([]);
  const [animatedFrom, setAnimatedFrom] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [total, setTotal] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const generation = useRef(0);
  const loadMoreCtrl = useRef<AbortController | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const update = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(window.location.search);
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === q) return;
    const t = setTimeout(() => update({ q: trimmed }), 350);
    return () => clearTimeout(t);
  }, [text, q, update]);

  const buildUrl = useCallback(
    (p: number) => {
      const u = new URLSearchParams(filterParams);
      u.set("page", String(p));
      u.set("perPage", "24");
      return `/api/search?${u.toString()}`;
    },
    [filterParams],
  );

  const requestKey = `${filterParams}|${retryKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    loadMoreCtrl.current?.abort();
    loadMoreCtrl.current = null;

    const ctrl = new AbortController();
    generation.current += 1;

    fetch(buildUrl(1), { signal: ctrl.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error();
        return d;
      })
      .then((d) => {
        setResults(d.results);
        setAnimatedFrom(0);
        setHasNext(d.hasNextPage);
        setTotal(d.total);
        setPage(1);
        setError(false);
        setLoadingMore(false);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setError(true);
          setResults([]);
          setLoadingMore(false);
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadedKey(requestKey);
      });

    return () => ctrl.abort();
  }, [buildUrl, requestKey]);

  const loadMore = useCallback(async () => {
    if (!hasNext || loadMoreCtrl.current) return;

    const ctrl = new AbortController();
    loadMoreCtrl.current = ctrl;
    const gen = generation.current;
    setLoadingMore(true);
    setError(false);

    try {
      const r = await fetch(buildUrl(page + 1), { signal: ctrl.signal });
      const d = await r.json();
      if (!r.ok) throw new Error();
      if (gen !== generation.current) return;

      setResults((prev) => {
        const seen = new Set(prev.map((a) => a.id));
        const incoming = (d.results as AnimeSummary[]).filter((a) => !seen.has(a.id));
        setAnimatedFrom(prev.length);
        return [...prev, ...incoming];
      });
      setHasNext(d.hasNextPage);
      setPage((p) => p + 1);
    } catch {
      if (!ctrl.signal.aborted && gen === generation.current) setError(true);
    } finally {
      if (loadMoreCtrl.current === ctrl) {
        loadMoreCtrl.current = null;
        if (gen === generation.current) setLoadingMore(false);
      }
    }
  }, [buildUrl, hasNext, page]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || loadingMore || !hasNext || error) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: "450px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [error, hasNext, loadMore, loading, loadingMore]);

  const years = useMemo(() => {
    const y = new Date().getFullYear() + 1;
    return Array.from({ length: y - 1969 }, (_, i) => String(y - i));
  }, []);

  const activeCount = [genre, year, season, format, status].filter(Boolean).length;
  const clearAll = () => {
    const patch: Record<string, string> = { q: "" };
    for (const k of FILTER_KEYS) patch[k] = "";
    setText("");
    update(patch);
  };

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Browse anime</h1>

      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Filter by title…"
            aria-label="Search titles"
            className="h-11 w-full border-border bg-card pl-9 pr-3 text-sm placeholder:text-dim focus-visible:border-primary dark:bg-card"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className={cn(
            "h-11 shrink-0 gap-2 border-border bg-card px-3.5 text-sm lg:hidden",
            activeCount
              ? "border-primary/70 text-primary hover:border-primary hover:text-primary"
              : "text-soft hover:border-primary/50 hover:text-foreground",
          )}
        >
          <SlidersHorizontal
            className={cn("size-4 transition-transform duration-200", showFilters && "rotate-90")}
          />
          <span>Filters</span>
          {activeCount > 0 && (
            <Badge variant="default" className="h-4.5 min-w-4.5 px-1 text-[10px] font-bold">
              {activeCount}
            </Badge>
          )}
        </Button>
      </div>

      <div
        className={cn(
          "mt-3 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid lg:grid-cols-6",
          showFilters ? "grid" : "hidden",
        )}
      >
        <FilterSelect
          id="filter-genre"
          label="Genre"
          value={genre}
          onChange={(v) => update({ genre: v })}
          options={GENRES.map((g) => ({ value: g, label: g }))}
        />
        <FilterSelect
          id="filter-year"
          label="Year"
          value={year}
          onChange={(v) => update({ year: v })}
          options={years.map((y) => ({ value: y, label: y }))}
        />
        <FilterSelect
          id="filter-season"
          label="Season"
          value={season}
          onChange={(v) => update({ season: v })}
          options={SEASONS.map((s) => ({ value: s, label: titleCase(s) }))}
        />
        <FilterSelect
          id="filter-format"
          label="Format"
          value={format}
          onChange={(v) => update({ format: v })}
          options={FORMATS.map((f) => ({ value: f, label: formatLabel(f) }))}
        />
        <FilterSelect
          id="filter-status"
          label="Status"
          value={status}
          onChange={(v) => update({ status: v })}
          options={AIR_STATUSES.map((s) => ({ value: s, label: titleCase(s) }))}
        />
        <FilterSelect
          id="filter-sort"
          label="Sort"
          value={sort}
          onChange={(v) => update({ sort: v })}
          options={SORTS}
        />
      </div>

      <div className="mt-4 flex min-h-7 flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {!loading && !error && (
          <span className="inline-flex items-center gap-1">
            {total >= 5000 ? (
              <span className="font-medium text-foreground tabular-nums">5,000+</span>
            ) : total === 0 ? (
              <span className="font-medium text-foreground tabular-nums">0</span>
            ) : (
              <NumberTicker
                key={`${filterParams}-${total}`}
                value={total}
                className="font-medium tracking-normal text-foreground dark:text-foreground"
              />
            )}
            <span>results</span>
          </span>
        )}
        {(q || activeCount > 0 || sort) && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={clearAll}
            className="gap-1 rounded-full border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-primary hover:text-foreground"
          >
            <X className="size-3" /> Clear all
          </Button>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <CardGrid>
            {Array.from({ length: 12 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </CardGrid>
        ) : error && results.length === 0 ? (
          <Card className="bg-card py-0 ring-border">
            <CardContent className="p-8 text-center">
              <p className="text-soft">Couldn&apos;t load results.</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRetryKey((k) => k + 1)}
                className="mt-3 border-border bg-background hover:border-primary"
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : results.length === 0 ? (
          <Card className="bg-card py-0 ring-border">
            <CardContent className="p-8 text-center text-muted-foreground">
              No anime match these filters.
            </CardContent>
          </Card>
        ) : (
          <>
            <CardGrid>
              {results.map((a, index) => {
                const isNew = index >= animatedFrom;
                return isNew ? (
                  <BlurFade
                    key={a.id}
                    duration={0.28}
                    delay={Math.min((index - animatedFrom) * 0.025, 0.25)}
                    offset={8}
                    blur="4px"
                    className="min-w-0"
                  >
                    <AnimeCard anime={a} />
                  </BlurFade>
                ) : (
                  <AnimeCard key={a.id} anime={a} />
                );
              })}
              {loadingMore &&
                Array.from({ length: 6 }, (_, i) => <CardSkeleton key={`loading-${i}`} />)}
            </CardGrid>
            <div
              ref={sentinelRef}
              className="mt-8 flex min-h-14 items-center justify-center"
              aria-live="polite"
            >
              {loadingMore ? (
                <span role="status" className="sr-only">
                  Loading more anime…
                </span>
              ) : hasNext ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={loadMore}
                  className="border-border bg-card px-6 text-soft hover:border-primary hover:text-foreground"
                >
                  {error ? "Retry loading" : "Load more"}
                </Button>
              ) : (
                <span className="text-sm text-muted-foreground">You’ve reached the end.</span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
