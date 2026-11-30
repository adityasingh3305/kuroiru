"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Embedded player provider (same one used by AnimeTM). */
export const STREAM_BASE_URL = "https://megaplay.buzz";
export const STREAM_ORIGIN = STREAM_BASE_URL;

export type StreamLang = "sub" | "dub";

export interface StreamOptions {
  autoPlay?: boolean;
  autoSkip?: boolean;
}

/** Builds the embeddable player URL for a MyAnimeList id + episode number. */
export function buildStreamUrl(
  malId: number,
  episode: number,
  lang: StreamLang,
  opts: StreamOptions = {},
): string {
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
        const next = { ...get().positions, [animeId]: { ...pos, updatedAt: Date.now() } };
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
