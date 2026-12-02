"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import type { AnimeSummary } from "@/lib/types";
import SearchDropdown, { type SearchPhase } from "./SearchDropdown";
import { useAnimeModal } from "../anime/useOpenAnime";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function useSearch(q: string) {
  const term = q.trim();
  const [state, setState] = useState<{
    term: string;
    phase: SearchPhase;
    results: AnimeSummary[];
  }>({ term: "", phase: "idle", results: [] });
  const [activeState, setActiveState] = useState<{ term: string; index: number }>({
    term: "",
    index: -1,
  });

  useEffect(() => {
    if (term.length < 2) return;

    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setState({ term, phase: "fetching", results: [] });
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&perPage=7`, {
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (ctrl.signal.aborted) return;
        setState({ term, phase: "done", results: data.results ?? [] });
      } catch {
        if (!ctrl.signal.aborted) {
          setState({ term, phase: "error", results: [] });
        }
      }
    }, 250);

    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const phase: SearchPhase =
    term.length < 2 ? "idle" : state.term === term ? state.phase : "debouncing";
  const results = term.length >= 2 && state.term === term ? state.results : [];
  const active = activeState.term === term ? activeState.index : -1;

  const setActive = useCallback(
    (next: number | ((prev: number) => number)) => {
      setActiveState((prev) => {
        const current = prev.term === term ? prev.index : -1;
        return { term, index: typeof next === "function" ? next(current) : next };
      });
    },
    [term],
  );

  return { phase, results, active, setActive };
}

export default function SearchInput() {
  const router = useRouter();
  const { open } = useAnimeModal();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const { phase, results, active, setActive } = useSearch(q);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.tagName === "SELECT" ||
          t.isContentEditable);
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      if (e.key === "f" || e.key === "F" || e.key === "/") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goAll = useCallback(() => {
    const term = q.trim();
    if (!term) return;
    setFocused(false);
    inputRef.current?.blur();
    router.push(`/search?q=${encodeURIComponent(term)}`);
  }, [q, router]);

  const pick = useCallback(
    (a: AnimeSummary) => {
      setFocused(false);
      inputRef.current?.blur();
      open(a.id);
    },
    [open],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && active < results.length) pick(results[active]);
      else goAll();
    } else if (e.key === "Escape") {
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  const showDropdown = focused && phase !== "idle";
  const activeId =
    showDropdown && active >= 0
      ? active < results.length
        ? `search-opt-${results[active].id}`
        : "search-opt-all"
      : undefined;

  return (
    <div
      className="relative w-full"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setFocused(false);
        }
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
      <Input
        ref={inputRef}
        role="combobox"
        aria-expanded={showDropdown}
        aria-haspopup="listbox"
        aria-autocomplete="list"
        aria-controls="search-results-listbox"
        aria-activedescendant={activeId}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={onKeyDown}
        placeholder="Search anime…"
        aria-label="Search anime"
        autoComplete="off"
        className="h-10 w-full border-border bg-card pl-9 pr-9 text-sm text-foreground placeholder:text-dim focus-visible:border-primary focus-visible:ring-primary/30 dark:bg-card"
      />
      {q ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Clear search"
          onClick={() => {
            setQ("");
            inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-dim hover:text-foreground"
        >
          <X className="size-3.5" />
        </Button>
      ) : (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-dim md:block">
          F
        </kbd>
      )}
      {showDropdown && (
        <SearchDropdown
          query={q}
          results={results}
          phase={phase}
          active={active}
          onPick={pick}
          onAll={goAll}
          onHover={setActive}
        />
      )}
    </div>
  );
}
