import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAnimeDetail } from "@/lib/anilist";
import WatchView from "@/components/watch/WatchView";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { AnimeDetail } from "@/lib/types";

export const revalidate = 900;

type Props = { params: Promise<{ id: string }> };

function parse(id: string) {
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = parse((await params).id);
  try {
    const anime = n ? await getAnimeDetail(n) : null;
    if (!anime) return { title: "Watch" };
    return {
      title: `Watch ${anime.title}`,
      description: anime.description?.slice(0, 160),
      openGraph: {
        title: `Watch ${anime.title}`,
        images: anime.cover ? [anime.cover] : [],
      },
    };
  } catch {
    return { title: "Watch" };
  }
}

export default async function WatchPage({ params }: Props) {
  const n = parse((await params).id);
  if (!n) notFound();

  let anime: AnimeDetail | null = null;
  let failed = false;
  try {
    anime = await getAnimeDetail(n);
  } catch {
    failed = true;
  }
  if (!failed && !anime) notFound();

  if (!anime) {
    return (
      <div className="grid min-h-[45vh] place-items-center px-4">
        <Card className="w-full max-w-sm items-center gap-3 bg-card p-6 text-center ring-border">
          <p className="text-base font-medium text-soft">
            Couldn&apos;t load this anime right now.
          </p>
          <p className="text-xs text-muted-foreground">
            AniList may be temporarily unreachable.
          </p>
          <div className="mt-1 flex items-center gap-2">
            <a
              href={`/watch/${n}`}
              className={cn(buttonVariants({ variant: "default", size: "sm" }), "px-4")}
            >
              Try again
            </a>
            <Link
              href={`/anime/${n}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "border-border bg-background/60 px-4",
              )}
            >
              Details
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1500px] space-y-3">
          <Skeleton className="h-8 w-64 rounded-lg" />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Skeleton className="aspect-video w-full rounded-xl" />
            <Skeleton className="h-[420px] w-full rounded-xl" />
          </div>
        </div>
      }
    >
      <WatchView key={anime.id} anime={anime} />
    </Suspense>
  );
}
