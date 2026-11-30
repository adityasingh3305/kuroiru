/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const SECTIONS = [
  {
    title: "Deleted",
    items: [
      "Dead API routes: /api/calendar, /api/trending, /api/episodes/[id] (unreferenced anywhere)",
      "Tracked build artifact tsconfig.tsbuildinfo and unused netlify.toml",
      "Single-caller wrapper modules folded into their owners: watchStatus.ts, useAniZip.ts, NextEpisodeCard.tsx",
      "Dead GraphQL fields (meanScore, allTime, duplicate isAdult, unused popularity), dead HeroCarousel feature flags, unused AnimeDetailView store subscription, no-op Zustand migrate, redundant syncCallId, and dead SearchView loadMore branches",
    ],
  },
  {
    title: "Bugs Fixed",
    items: [
      ".gitignore UTF-8 BOM prevented git from ignoring node_modules",
      "useAnimeModal used a per-component ref so closing the modal never called router.back()",
      "gql() retried 404s and threw 502 instead of returning 404 / notFound() for missing anime IDs",
      "Nested ConfirmDialog inside AnimeModal closed both modals on Escape and conflicted on body scroll lock",
      "ListView popped window.confirm after track() had already marked the anime Completed, and deleted without confirmation",
      "AnimeDetailView blurred AniZip Fanart banners because it only checked anime.banner",
      "TabInfo had a specials/now=0 mismatch with NextEpisodeCard, duplicate 60s timers, and duplicate countdown helpers",
      "TabEpisodes defined EpisodeRow inside render (remounting every row on toggle), dropped specials-only anime, and leaked stale specials",
      "TabMusic kept the playback error banner stuck after toggling audio-only and didn't reset state on animeId change",
      "SearchInput didn't check res.ok (showing 'No results' on 502) and stole F/'/' shortcuts while dialogs were open",
      "HeroCarousel displayed slide index instead of real trending rank, called setState during render, and shifted vertically across slides and async Clearlogo/Fanart loads",
      "store.ts didn't clear pendingOps on AniList disconnect and left 1-ep anime Completed at 0/1 progress",
      "AnilistSync push() kept running after unmount and didn't clear pushed pendingOps",
      "sw.js evicted precached shell routes (/, /manifest.json, /icon.svg) once cache exceeded 80 entries",
      "AiringCalendar flashed 'Nothing scheduled' before hydration and ScrollProgress went stale on route change",
    ],
  },
  {
    title: "Simplified & Optimized",
    items: [
      "Unified modal Escape stack, focus trap, focus restoration, and reference-counted scroll lock in src/lib/useDialog.ts",
      "Replaced ConfirmDialog inline <style> and imperative mouse style handlers with Tailwind classes",
      "Replaced buggy 130-line custom Select in SearchView with accessible native <select>, aborted in-flight loadMore on filter change, and removed spRef/setTimeout(0) hacks",
      "Added bounded synchronous resolved cache to aniZip.ts to avoid loading flashes across tabs and slides",
      "Fetched schedule page 1 before batching pairs instead of firing 4 parallel requests blindly, and replaced manual themeCache with Next.js revalidate",
      "Consolidated 3 reduced-motion CSS blocks, removed conflicting button transition utilities, tightened production CSP, and made ListView counts O(N)",
    ],
  },
];

export default function App() {
  return (
    <main className="min-h-screen bg-[#151515] px-6 py-10 text-[#e6e6e6]">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="border-b border-[#333] pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Kuro<span className="text-[#bbdbdf]">iru</span> — Fixed Codebase
          </h1>
          <p className="mt-1 text-sm text-[#9d9d9d]">
            The audited, simplified, and verified repository has been copied into{" "}
            <code className="rounded bg-[#222] px-1.5 py-0.5 text-[#bbdbdf]">/kuroiru</code>.
          </p>
        </header>

        {SECTIONS.map((section) => (
          <section key={section.title} className="space-y-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#bbdbdf]">
              {section.title}
            </h2>
            <ul className="space-y-1.5 rounded-xl border border-[#333] bg-[#1e1e1e] p-4 text-sm text-[#d4d4d4]">
              {section.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-[#808080]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
