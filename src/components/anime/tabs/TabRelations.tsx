"use client";

import type { AnimeDetail } from "@/lib/types";
import { titleCase } from "@/lib/format";
import AnimeCard from "../AnimeCard";
import { Badge } from "@/components/ui/badge";

const ORDER = [
  "PARENT",
  "PREQUEL",
  "SEQUEL",
  "SIDE STORY",
  "SPIN OFF",
  "ALTERNATIVE",
  "SUMMARY",
  "ADAPTATION",
  "CHARACTER",
  "OTHER",
];

export default function TabRelations({ anime }: { anime: AnimeDetail }) {
  const groups = new Map<string, typeof anime.relations>();
  for (const r of anime.relations) {
    const arr = groups.get(r.relationType) ?? [];
    arr.push(r);
    groups.set(r.relationType, arr);
  }
  const keys = [...groups.keys()].sort(
    (a, b) =>
      (ORDER.indexOf(a) === -1 ? 99 : ORDER.indexOf(a)) -
      (ORDER.indexOf(b) === -1 ? 99 : ORDER.indexOf(b)),
  );

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-dim">Franchise</h2>
        {keys.length === 0 ? (
          <p className="text-sm text-muted-foreground">No related anime found.</p>
        ) : (
          <div className="space-y-5">
            {keys.map((k) => {
              const items = groups.get(k)!;
              return (
                <div key={k}>
                  <div className="mb-2.5 flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-primary">{titleCase(k)}</h3>
                    <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px] text-muted-foreground">
                      {items.length}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
                    {items.map((r) => (
                      <AnimeCard key={r.anime.id} anime={r.anime} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {anime.recommendations.length > 0 && (
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-dim">
            You might also like
          </h2>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
            {anime.recommendations.slice(0, 10).map((r) => (
              <AnimeCard key={r.id} anime={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
