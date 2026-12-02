"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AnimeSummary } from "@/lib/types";

/** Embedded player provider. */
export const STREAM_BASE_URL = "https://megaplay.buzz";
export const STREAM_ORIGIN = STREAM_BASE_URL;

export type StreamLang = "sub" | "dub";

export interface StreamOptions {
  autoPlay?: boolean;
  autoSkip?: boolean;
}

/**
 * Returns the number of released episodes for an anime, or `null` if unknown
 * (e.g. a released/ongoing show without an AniList episode count or airing schedule).
 */
export function getReleasedEpisodeCount(
  anime: Pick<AnimeSummary, "status" | "episodes" | "nextAiring">,
): number | null {
  if (anime.status === "NOT_YET_RELEASED") return 0;
  if (anime.nextAiring) return Math.max(0, anime.nextAiring.episode - 1);
  return anime.episodes;
}

/** Returns whether an episode with an optional UTC airdate has already aired. */
export function isEpisodeReleased(
  airDateUtc: string | undefined,
  now: number = Date.now(),
): boolean {
  if (!airDateUtc) return true;
  const parsed = Date.parse(airDateUtc);
  return !Number.isFinite(parsed) || parsed <= now;
}

/**
 * Builds the embeddable player URL for a MyAnimeList id + episode number.
 * Returns null if inputs are not valid positive integers / known language.
 */
export function buildStreamUrl(
  malId: number,
  episode: number,
  lang: StreamLang,
  opts: StreamOptions = {},
): string | null {
  if (!Number.isInteger(malId) || malId <= 0) return null;
  if (!Number.isInteger(episode) || episode <= 0) return null;
  if (lang !== "sub" && lang !== "dub") return null;

  const params = new URLSearchParams();
  if (opts.autoPlay) params.set("autoPlay", "1");
  if (opts.autoSkip) params.set("autoSkip", "1");
  const qs = params.toString();
  return `${STREAM_BASE_URL}/stream/mal/${malId}/${episode}/${lang}${qs ? `?${qs}` : ""}`;
}

export interface WatchPosition {
  episode: number;
  time: number;
  duration: number;
  updatedAt: number;
}

interface PlayerPrefs {
  language: StreamLang;
  autoPlay: boolean;
  autoSkip: boolean;
  autoNext: boolean;
  /** Last watched position per AniList anime id. */
  positions: Record<number, WatchPosition>;
  setLanguage: (l: StreamLang) => void;
  toggle: (key: "autoPlay" | "autoSkip" | "autoNext") => void;
  savePosition: (animeId: number, pos: Omit<WatchPosition, "updatedAt">) => void;
  clearPosition: (animeId: number) => void;
}

const MAX_POSITIONS = 100;

export const usePlayerPrefs = create<PlayerPrefs>()(
  persist(
    (set, get) => ({
      language: "sub",
      autoPlay: true,
      autoSkip: false,
      autoNext: true,
      positions: {},

      setLanguage: (language) => set({ language }),
      toggle: (key) => set({ [key]: !get()[key] } as Partial<PlayerPrefs>),

      savePosition: (animeId, pos) => {
        if (!Number.isInteger(animeId) || animeId <= 0) return;
        if (!Number.isInteger(pos.episode) || pos.episode <= 0) return;
        if (!Number.isFinite(pos.time) || pos.time < 0) return;
        if (!Number.isFinite(pos.duration) || pos.duration < 0) return;

        const safeTime = pos.duration > 0 ? Math.min(pos.time, pos.duration) : pos.time;
        const next = {
          ...get().positions,
          [animeId]: {
            episode: pos.episode,
            time: safeTime,
            duration: pos.duration,
            updatedAt: Date.now(),
          },
        };
        const keys = Object.keys(next);
        if (keys.length > MAX_POSITIONS) {
          const oldest = keys
            .map((k) => [k, next[Number(k)].updatedAt] as const)
            .sort((a, b) => a[1] - b[1])[0][0];
          delete next[Number(oldest)];
        }
        set({ positions: next });
      },

      clearPosition: (animeId) => {
        const next = { ...get().positions };
        delete next[animeId];
        set({ positions: next });
      },
    }),
    {
      name: "kuroiru-player",
      version: 1,
      skipHydration: true,
      partialize: (s) => ({
        language: s.language,
        autoPlay: s.autoPlay,
        autoSkip: s.autoSkip,
        autoNext: s.autoNext,
        positions: s.positions,
      }),
    },
  ),
);
