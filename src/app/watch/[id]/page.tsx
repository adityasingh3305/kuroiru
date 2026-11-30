import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAnimeDetail } from "@/lib/anilist";
import WatchView from "@/components/watch/WatchView";
import { Skeleton } from "@/components/ui/skeleton";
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
    return { title: anime ? `Watch ${anime.title}` : "Watch" };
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
      <div className="grid min-h-[40vh] place-items-center text-center">
        <div>
          <p className="text-base font-medium text-soft">Couldn&apos;t load this anime right now.</p>
          <a href={`/watch/${n}`} className="mt-3 inline-block text-sm text-primary hover:underline">
            Try again
          </a>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<Skeleton className="mx-auto aspect-video w-full max-w-[1500px] rounded-xl" />}>
      <WatchView key={anime.id} anime={anime} />
    </Suspense>
  );
}
