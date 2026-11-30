"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AnimeSummary } from "@/lib/types";
import AnimeCard from "../anime/AnimeCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function TrendingSection({
  title,
  items,
  href,
}: {
  title: string;
  items: AnimeSummary[];
  href?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  if (items.length === 0) return null;
  const scroll = (d: number) =>
    ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.85, behavior: "smooth" });

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-base font-bold tracking-tight sm:text-xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-1.5">
          {href && (
            <Link
              href={href}
              className={cn(
                buttonVariants({ variant: "link", size: "sm" }),
                "h-auto px-1 py-0.5 text-xs sm:text-sm",
              )}
            >
              View all
            </Link>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Scroll left"
            onClick={() => scroll(-1)}
            className="hidden rounded-full border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground sm:inline-flex"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Scroll right"
            onClick={() => scroll(1)}
            className="hidden rounded-full border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground sm:inline-flex"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
      <div
        ref={ref}
        className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 sm:-mx-6 sm:gap-4 sm:px-6"
      >
        {items.map((a, idx) => (
          <AnimeCard
            key={a.id}
            anime={a}
            priority={idx < 6}
            className="w-[126px] shrink-0 snap-start sm:w-[160px] lg:w-[176px]"
          />
        ))}
      </div>
    </section>
  );
}
