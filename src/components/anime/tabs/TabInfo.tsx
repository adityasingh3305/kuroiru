"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Play, Star, Trophy } from "lucide-react";
import type { AnimeDetail } from "@/lib/types";
import { countdown, titleCase, formatLabel } from "@/lib/format";
import { cleanEpisodeText, mappingLinks, splitEpisodes, useAniZip } from "@/lib/aniZip";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BorderBeam } from "@/components/ui/border-beam";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { NumberTicker } from "@/components/ui/number-ticker";
import { cn } from "@/lib/utils";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 text-sm last:border-0">
      <dt className="shrink-0 text-dim">{label}</dt>
      <dd className="min-w-0 text-right text-soft">{value}</dd>
    </div>
  );
}

export default function TabInfo({ anime }: { anime: AnimeDetail }) {
  const [expanded, setExpanded] = useState(false);
  const [trailer, setTrailer] = useState(false);
  const [now, setNow] = useState(0);
  const { data: zip, loading: zipLoading } = useAniZip(anime.id);

  useEffect(() => {
    const init = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      clearTimeout(init);
      clearInterval(t);
    };
  }, []);

  const streaming = anime.externalLinks.filter((l) => l.type === "STREAMING");
  const social = anime.externalLinks
    .filter((l) => l.type !== null && l.type !== "STREAMING")
    .slice(0, 6);
  const extra = mappingLinks(zip).filter(
    (l) => !social.some((s) => s.site.toLowerCase() === l.name.toLowerCase()),
  );
  const desc = anime.description ?? "No synopsis available.";
  const long = desc.length > 420;

  const zipNext =
    now > 0 && zip
      ? splitEpisodes(zip).main.find(
          (e) => e.airDateUtc && new Date(e.airDateUtc).getTime() > now - 60_000,
        )
      : undefined;
  const zipNextAirAt = zipNext?.airDateUtc ? new Date(zipNext.airDateUtc) : null;
  const zipNextTitle = cleanEpisodeText(zipNext?.title?.en ?? zipNext?.title?.["x-jat"]);
  const zipNextSummary = cleanEpisodeText(zipNext?.summary ?? zipNext?.overview);

  const seasonLabel = [titleCase(anime.season), anime.year].filter(Boolean).join(" ") || null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-6">
        {zipNext && zipNextAirAt ? (
          <Card className="relative flex-row gap-3 overflow-hidden bg-card p-3 ring-border transition-colors hover:ring-primary/60">
            {zipNext.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={zipNext.image}
                alt=""
                loading="lazy"
                className="hidden h-20 w-36 shrink-0 rounded-md object-cover sm:block"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
                <CalendarClock className="size-3.5 shrink-0" />
                <AnimatedShinyText
                  shimmerWidth={80}
                  className="mx-0 font-semibold text-primary/90 dark:text-primary/90"
                >
                  Next episode · Ep {zipNext.episode}
                </AnimatedShinyText>
              </div>
              {zipNextTitle && (
                <p className="mt-0.5 truncate text-sm font-semibold text-soft">{zipNextTitle}</p>
              )}
              {zipNextSummary && (
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{zipNextSummary}</p>
              )}
              <p className="mt-1.5 text-xs text-dim">
                <span className="font-semibold text-soft">
                  {countdown(zipNextAirAt.getTime(), now)}
                </span>
                {" · "}
                {zipNextAirAt.toLocaleString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            <BorderBeam size={110} duration={10} colorFrom="#bbdbdf" colorTo="#96ca8e" />
          </Card>
        ) : (
          anime.nextAiring &&
          now > 0 && (
            <Card className="relative overflow-hidden bg-watching/10 py-0 ring-watching/40">
              <CardContent className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-watching" />
                <span className="min-w-0">
                  Episode <b>{anime.nextAiring.episode}</b> airs in{" "}
                  <b className="text-watching">
                    {countdown(anime.nextAiring.airingAt * 1000, now)}
                  </b>
                  <span className="ml-2 inline-block text-xs text-dim">
                    {new Date(anime.nextAiring.airingAt * 1000).toLocaleString([], {
                      weekday: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </span>
              </CardContent>
              <BorderBeam size={90} duration={10} colorFrom="#96ca8e" colorTo="#bbdbdf" />
            </Card>
          )
        )}

        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">Synopsis</h2>
          <p
            className={cn(
              "whitespace-pre-line text-sm leading-relaxed text-soft sm:text-[15px]",
              !expanded && long && "line-clamp-6",
            )}
          >
            {desc}
          </p>
          {long && (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 h-auto px-0 text-sm text-primary"
            >
              {expanded ? "Show less" : "Read more"}
            </Button>
          )}
        </section>

        {anime.genres.length > 0 && (
          <section className="flex flex-wrap gap-1.5 sm:gap-2">
            {anime.genres.map((g) => (
              <Link
                key={g}
                href={`/search?genre=${encodeURIComponent(g)}`}
                className={cn(
                  badgeVariants({ variant: "outline" }),
                  "h-6.5 border-border bg-card px-3 text-xs text-primary transition-colors hover:border-primary hover:bg-primary/10 active:scale-95",
                )}
              >
                {g}
              </Link>
            ))}
          </section>
        )}

        {anime.trailer?.site === "youtube" && (
          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">Trailer</h2>
            {trailer ? (
              <div className="relative aspect-video w-full max-w-lg overflow-hidden rounded-xl border border-border">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(anime.trailer.id)}?autoplay=1`}
                  title="Trailer"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setTrailer(true)}
                className="group relative block aspect-video w-full max-w-lg overflow-hidden rounded-xl border border-border transition-colors hover:border-primary/70 focus-visible:ring-2 focus-visible:ring-primary"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${encodeURIComponent(anime.trailer.id)}/hqdefault.jpg`}
                  alt="Trailer thumbnail"
                  className="h-full w-full object-cover transition-transform duration-300 [@media(hover:hover)]:group-hover:scale-105"
                />
                <span className="absolute inset-0 grid place-items-center bg-black/35">
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-white/95 text-background shadow-lg transition-transform duration-200 [@media(hover:hover)]:group-hover:scale-110 group-active:scale-95">
                    <Play className="ml-0.5 size-6 fill-background" />
                  </span>
                </span>
              </button>
            )}
          </section>
        )}

        {(streaming.length > 0 || anime.streamingEpisodes.length > 0) && (
          <section>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">
              Where to watch
            </h2>
            <div className="flex flex-wrap gap-2">
              {streaming.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "h-8 gap-2 border-border bg-card px-3 text-xs font-semibold text-foreground hover:border-primary hover:bg-card",
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: l.color ?? "#bbdbdf" }}
                  />
                  {l.site}
                </a>
              ))}
            </div>
            {anime.streamingEpisodes.length > 0 && (
              <ul className="thin-scroll mt-3 grid max-h-72 gap-2 overflow-y-auto p-0.5 pr-1.5 sm:grid-cols-2">
                {anime.streamingEpisodes.slice(0, 40).map((e, i) => (
                  <li key={`${e.url}-${i}`} className="min-w-0">
                    <a href={e.url} target="_blank" rel="noreferrer noopener" className="block">
                      <Card className="flex-row items-center gap-3 bg-card p-2 ring-border transition-colors hover:ring-primary/70 active:scale-[0.99]">
                        {e.thumbnail && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={e.thumbnail}
                            alt=""
                            loading="lazy"
                            className="h-12 w-20 shrink-0 rounded object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-medium text-soft">{e.title}</div>
                          <div className="mt-0.5 text-[10px] text-dim">{e.site}</div>
                        </div>
                      </Card>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <aside className="min-w-0 space-y-5">
        {anime.rankings.length > 0 && (
          <Card className="bg-card py-0 ring-border">
            <CardContent className="space-y-2 p-3.5">
              {anime.rankings.map((r, i) => (
                <div
                  key={`${r.context}-${r.rank}-${i}`}
                  className="flex items-center gap-2 text-xs text-soft sm:text-sm"
                >
                  {r.context.toLowerCase().includes("rated") ? (
                    <Star className="size-3.5 shrink-0 text-planned" />
                  ) : (
                    <Trophy className="size-3.5 shrink-0 text-primary" />
                  )}
                  <span className="min-w-0">
                    <span className="font-semibold">#{r.rank}</span>{" "}
                    <span className="text-muted-foreground">{r.context}</span>
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="bg-card py-0 ring-border">
          <CardContent className="px-4 py-1">
            <dl>
              <Row label="Format" value={formatLabel(anime.format)} />
              <Row label="Episodes" value={anime.episodes} />
              <Row label="Duration" value={anime.duration ? `${anime.duration} min` : null} />
              <Row label="Status" value={titleCase(anime.status)} />
              <Row
                label="Aired"
                value={
                  anime.startDate
                    ? `${anime.startDate}${
                        anime.endDate && anime.endDate !== anime.startDate
                          ? ` → ${anime.endDate}`
                          : ""
                      }`
                    : null
                }
              />
              <Row label="Season" value={seasonLabel} />
              <Row label="Source" value={titleCase(anime.source)} />
              <Row label="Studio" value={anime.studios.slice(0, 3).join(", ")} />
              <Row label="Score" value={anime.score ? `${anime.score}%` : null} />
              <Row
                label="Popularity"
                value={
                  anime.popularity ? (
                    <NumberTicker
                      value={anime.popularity}
                      className="tracking-normal text-soft dark:text-soft"
                    />
                  ) : null
                }
              />
              <Row
                label="Favourites"
                value={
                  anime.favourites ? (
                    <NumberTicker
                      value={anime.favourites}
                      className="tracking-normal text-soft dark:text-soft"
                    />
                  ) : null
                }
              />
            </dl>
          </CardContent>
        </Card>

        {anime.tags.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">Tags</h3>
            <div className="flex flex-wrap gap-1.5">
              {anime.tags.map((t) => (
                <Badge
                  key={t.name}
                  variant="secondary"
                  className="h-5.5 rounded-md bg-secondary px-2 text-[11px] font-normal text-muted-foreground"
                >
                  {t.name} <span className="text-dim">{t.rank}%</span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {anime.synonyms.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-dim">
              Synonyms
            </h3>
            <ul className="space-y-0.5 text-xs text-muted-foreground">
              {anime.synonyms.slice(0, 5).map((s) => (
                <li key={s} className="break-words">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {anime.siteUrl && (
            <a
              href={anime.siteUrl}
              target="_blank"
              rel="noreferrer noopener"
              className={cn(
                buttonVariants({ variant: "outline", size: "xs" }),
                "h-7 border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-primary hover:text-foreground",
              )}
            >
              AniList ↗
            </a>
          )}
          {social.map((l) => (
            <a
              key={l.url}
              href={l.url}
              target="_blank"
              rel="noreferrer noopener"
              className={cn(
                buttonVariants({ variant: "outline", size: "xs" }),
                "h-7 border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-primary hover:text-foreground",
              )}
            >
              {l.site} ↗
            </a>
          ))}
          {extra.map((l) => (
            <a
              key={l.name}
              href={l.url}
              target="_blank"
              rel="noreferrer noopener"
              className={cn(
                buttonVariants({ variant: "outline", size: "xs" }),
                "animate-in fade-in-0 h-7 border-border bg-card px-2.5 text-xs text-muted-foreground hover:border-primary hover:text-foreground",
              )}
            >
              {l.name} ↗
            </a>
          ))}
          {zipLoading &&
            [0, 1, 2].map((n) => <Skeleton key={n} className="h-7 w-16 rounded-md" />)}
        </div>
      </aside>
    </div>
  );
}
