"use client";

import type { AnimeDetail } from "@/lib/types";
import { titleCase } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

function Avatar({ src, alt }: { src: string | null; alt: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="h-14 w-10 shrink-0 rounded-md object-cover sm:h-16 sm:w-12"
    />
  ) : (
    <div className="h-14 w-10 shrink-0 rounded-md bg-secondary sm:h-16 sm:w-12" />
  );
}

export default function TabStaff({ anime }: { anime: AnimeDetail }) {
  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-dim">
          Characters &amp; voice actors
        </h2>
        {anime.characters.length === 0 ? (
          <p className="text-sm text-muted-foreground">No character data available.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
            {anime.characters.map((c) => (
              <Card
                key={c.id}
                className="flex-row items-stretch justify-between gap-0 bg-card py-0 ring-border"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2 p-2 sm:gap-3">
                  <Avatar src={c.image} alt={c.name} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-foreground sm:text-sm">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-dim sm:text-xs">{titleCase(c.role)}</div>
                  </div>
                </div>
                {c.voiceActor && (
                  <>
                    <Separator orientation="vertical" className="my-2 bg-border/60" />
                    <div className="flex min-w-0 flex-1 flex-row-reverse items-center gap-2 p-2 text-right sm:gap-3">
                      <Avatar src={c.voiceActor.image} alt={c.voiceActor.name} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs text-soft sm:text-sm">
                          {c.voiceActor.name}
                        </div>
                        <div className="text-[11px] text-dim sm:text-xs">Japanese</div>
                      </div>
                    </div>
                  </>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-dim">
          Production staff
        </h2>
        {anime.staff.length === 0 ? (
          <p className="text-sm text-muted-foreground">No staff data available.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
            {anime.staff.map((s) => (
              <Card
                key={`${s.id}-${s.role}`}
                className="flex-row items-center gap-3 bg-card p-2 ring-border"
              >
                <Avatar src={s.image} alt={s.name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-foreground">{s.name}</div>
                  <div className="line-clamp-2 text-xs text-dim">{s.role}</div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
