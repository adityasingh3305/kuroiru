"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Info, Plus, Check, Star } from "lucide-react";
import type { AnimeSummary } from "@/lib/types";
import { formatLabel, titleCase } from "@/lib/format";
import { useStore } from "@/lib/store";
import { pickImage, useAniZip } from "@/lib/aniZip";
import { AnimeLink } from "../anime/useOpenAnime";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge, badgeVariants } from "@/components/ui/badge";
import { BorderBeam } from "@/components/ui/border-beam";
import { AnimatedShinyText } from "@/components/ui/animated-shiny-text";
import { cn } from "@/lib/utils";

function HeroSlide({
  a,
  idx,
  active,
  near,
  tracked,
  onPlan,
}: {
  a: AnimeSummary;
  idx: number;
  active: boolean;
  near: boolean;
  tracked: boolean;
  onPlan: () => void;
}) {
  const [wanted, setWanted] = useState(near);
  useEffect(() => {
    if (near) setWanted(true);
  }, [near]);

  const { data } = useAniZip(wanted ? a.id : null);
  const [badFanart, setBadFanart] = useState<string | null>(null);
  const [loadedFanart, setLoadedFanart] = useState<string | null>(null);
  const [badLogo, setBadLogo] = useState<string | null>(null);
  const [loadedLogo, setLoadedLogo] = useState<string | null>(null);

  const fanartRaw = pickImage(data, "Fanart");
  const logoRaw = pickImage(data, "Clearlogo");
  const fanart = fanartRaw && fanartRaw !== badFanart ? fanartRaw : undefined;
  const logo = logoRaw && logoRaw !== badLogo ? logoRaw : undefined;

  const baseBg = a.banner ?? a.cover;
  const blurBase = !a.banner;
  const fanartReady = !!fanart && loadedFanart === fanart;
  const logoReady = !!logo && loadedLogo === logo;

  return (
    <div
      aria-hidden={!active}
      inert={!active}
      className={cn(
        "absolute inset-0 transition-opacity duration-700",
        active ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      {/* Base banner/cover stays mounted so fanart never flashes blank while loading */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={baseBg}
        alt=""
        loading={idx === 0 ? "eager" : "lazy"}
        className={cn(
          "absolute inset-0 h-full w-full object-cover object-center",
          blurBase && "scale-110 blur-2xl",
        )}
      />
      {fanart && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fanart}
          alt=""
          loading={idx === 0 ? "eager" : "lazy"}
          onLoad={() => setLoadedFanart(fanart)}
          onError={() => setBadFanart(fanart)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500",
            fanartReady ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
      <div className="absolute inset-0 flex items-end p-4 pb-8 sm:px-14 sm:py-8 lg:px-16 lg:py-10">
        <div className="flex w-full items-end gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={a.cover}
            alt=""
            className="hidden h-64 w-44 shrink-0 rounded-lg border border-border object-cover shadow-2xl md:block lg:h-72 lg:w-48"
          />
          <div className="flex min-w-0 max-w-2xl flex-1 flex-col">
            <div className="flex h-6 items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-soft">
              <Badge
                variant="outline"
                className="h-5 shrink-0 border-primary/40 bg-background/85 px-2 backdrop-blur-sm"
              >
                <AnimatedShinyText
                  shimmerWidth={70}
                  className="font-semibold text-primary/90 dark:text-primary/90"
                >
                  #{a.rank ?? idx + 1} Trending
                </AnimatedShinyText>
              </Badge>
              {a.score ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-planned tabular-nums">
                  <Star className="size-3 fill-planned text-planned" />
                  {(a.score / 10).toFixed(1)}
                </span>
              ) : null}
              {a.format && <span className="shrink-0">{formatLabel(a.format)}</span>}
              {a.year && (
                <span className="truncate text-muted-foreground">
                  {[titleCase(a.season), a.year].filter(Boolean).join(" ")}
                </span>
              )}
            </div>

            {/* Fixed-height title/logo box prevents vertical shifts across slides and async logo loads */}
            <div className="relative mt-2 flex h-14 items-center sm:mt-2.5 sm:h-20 lg:h-24">
              <h2
                className={cn(
                  "line-clamp-2 text-2xl font-bold leading-tight tracking-tight text-foreground transition-opacity duration-300 sm:text-4xl",
                  logoReady ? "sr-only" : "opacity-100",
                )}
              >
                {a.title}
              </h2>
              {logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logo}
                  alt=""
                  onLoad={() => setLoadedLogo(logo)}
                  onError={() => setBadLogo(logo)}
                  className={cn(
                    "absolute inset-y-0 left-0 my-auto max-h-full w-auto max-w-[min(100%,420px)] object-contain object-left mix-blend-screen drop-shadow-[0_2px_12px_rgba(0,0,0,.6)] transition-opacity duration-300",
                    logoReady ? "opacity-100" : "pointer-events-none opacity-0",
                  )}
                />
              )}
            </div>

            <div className="mt-2 flex h-6 items-center gap-1.5 overflow-hidden sm:mt-2.5">
              {a.genres.slice(0, 4).map((g) => (
                <Link
                  key={g}
                  href={`/search?genre=${encodeURIComponent(g)}`}
                  className={cn(
                    badgeVariants({ variant: "outline" }),
                    "h-5.5 shrink-0 border-primary/35 bg-primary/10 px-2.5 text-[11px] font-medium text-primary backdrop-blur-sm transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground active:scale-95",
                  )}
                >
                  {g}
                </Link>
              ))}
            </div>

            <div className="mt-2 h-10 sm:mt-3 sm:h-[60px]">
              {a.description && (
                <p className="line-clamp-2 text-xs leading-5 text-soft sm:line-clamp-3 sm:text-sm">
                  {a.description}
                </p>
              )}
            </div>

            <div className="mt-3 flex h-10 items-center gap-2 sm:mt-4">
              <AnimeLink
                id={a.id}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-10 shrink-0 gap-2 bg-white px-3.5 text-sm font-semibold text-background hover:bg-primary hover:text-primary-foreground sm:px-4",
                )}
              >
                <Info className="size-4" /> Details
              </AnimeLink>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onPlan}
                className={cn(
                  "h-10 min-w-[136px] shrink-0 gap-2 border-white/25 bg-background/55 px-3.5 text-sm text-foreground backdrop-blur-sm hover:border-primary hover:bg-background/80 sm:min-w-[148px] sm:px-4",
                  tracked && "border-watching/50 text-watching hover:border-watching",
                )}
              >
                {tracked ? <Check className="size-4" /> : <Plus className="size-4" />}
                {tracked ? "In your list" : "Plan to watch"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HeroCarousel({ items }: { items: AnimeSummary[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const entries = useStore((s) => s.entries);
  const hydrated = useStore((s) => s.hydrated);
  const track = useStore((s) => s.track);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const t = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 7000);
    return () => clearInterval(t);
  }, [paused, items.length]);

  if (items.length === 0) return null;
  const i = index % items.length;
  const go = (d: number) => setIndex((prev) => (prev + d + items.length) % items.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured anime"
      className="relative overflow-hidden rounded-xl border border-border bg-card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
      }}
    >
      <div className="relative h-[320px] sm:h-[400px] lg:h-[460px]">
        {items.map((a, idx) => {
          const dist = Math.abs(idx - i);
          const near = dist <= 1 || dist === items.length - 1;
          const tracked = !!(hydrated && entries[a.id]);
          return (
            <HeroSlide
              key={a.id}
              a={a}
              idx={idx}
              active={idx === i}
              near={near}
              tracked={tracked}
              onPlan={() => !tracked && track(a, { status: "PLANNING" })}
            />
          );
        })}
      </div>

      {items.length > 1 && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Previous slide"
            onClick={() => go(-1)}
            className="absolute left-2.5 top-1/2 hidden size-10 -translate-y-1/2 rounded-full border border-white/10 bg-background/60 text-foreground backdrop-blur-sm hover:scale-105 hover:border-primary/50 hover:bg-background/85 sm:inline-flex"
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label="Next slide"
            onClick={() => go(1)}
            className="absolute right-2.5 top-1/2 hidden size-10 -translate-y-1/2 rounded-full border border-white/10 bg-background/60 text-foreground backdrop-blur-sm hover:scale-105 hover:border-primary/50 hover:bg-background/85 sm:inline-flex"
          >
            <ChevronRight className="size-5" />
          </Button>
          <div className="absolute bottom-2.5 right-4 flex items-center gap-1.5 sm:bottom-3">
            {items.map((a, idx) => (
              <button
                type="button"
                key={a.id}
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === i ? "w-6 bg-primary" : "w-1.5 bg-white/40 hover:bg-white/75",
                )}
              />
            ))}
          </div>
        </>
      )}

      <BorderBeam
        size={220}
        duration={14}
        borderWidth={1.5}
        colorFrom="#bbdbdf"
        colorTo="#96ca8e"
      />
    </section>
  );
}
