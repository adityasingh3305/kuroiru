"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Compass, Home, User } from "lucide-react";
import SearchInput from "./SearchInput";
import AnilistSync from "../user/AnilistSync";
import { useStore } from "@/lib/store";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Browse", icon: Compass },
  { href: "/list", label: "My List", icon: Bookmark },
];

export default function Navbar() {
  const pathname = usePathname();
  const [syncOpen, setSyncOpen] = useState(false);
  const user = useStore((s) => s.anilistUser);
  const count = useStore((s) => (s.hydrated ? Object.keys(s.entries).length : 0));

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-2.5 px-3 sm:gap-5 sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg py-1 text-lg font-bold tracking-tight transition-opacity active:opacity-80"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" className="h-7 w-7" />
            <span className="hidden sm:inline">
              Kuro<span className="text-primary">iru</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" }),
                    "h-9 gap-1.5 px-3 text-sm",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {l.label}
                  {l.href === "/list" && count > 0 && (
                    <Badge
                      variant="default"
                      className="h-4 min-w-4 px-1.5 text-[10px] font-bold leading-none tabular-nums"
                    >
                      {count}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="min-w-0 flex-1 md:max-w-xl">
            <SearchInput />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => setSyncOpen(true)}
            aria-label="Account and AniList sync"
            className="h-10 w-10 shrink-0 gap-2 border-border bg-card px-0 text-soft hover:border-primary/70 hover:bg-card hover:text-foreground lg:w-auto lg:px-3"
          >
            {user?.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar} alt="" className="h-5 w-5 rounded-full object-cover" />
            ) : (
              <User className="size-4" />
            )}
            <span className="hidden max-w-[120px] truncate lg:inline">
              {user ? user.name : "AniList"}
            </span>
          </Button>
        </div>
      </header>

      {/* mobile bottom tab bar */}
      <nav
        aria-label="Tabs"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {LINKS.map((l) => {
          const Icon = l.icon;
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "group relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition-colors active:scale-95",
                active ? "text-primary" : "text-muted-foreground active:text-foreground",
              )}
            >
              {active && (
                <span className="absolute inset-x-6 top-0 h-[2px] rounded-full bg-primary" />
              )}
              <span className="relative">
                <Icon
                  className={cn(
                    "size-5 transition-transform",
                    active ? "-translate-y-0.5 scale-105" : "group-active:scale-90",
                  )}
                />
                {l.href === "/list" && count > 0 && (
                  <Badge
                    variant="default"
                    className="absolute -right-3.5 -top-1.5 h-4 min-w-4 px-1 text-[9px] font-bold leading-none tabular-nums"
                  >
                    {count}
                  </Badge>
                )}
              </span>
              <span>{l.label}</span>
            </Link>
          );
        })}
      </nav>

      <AnilistSync open={syncOpen} onOpenChange={setSyncOpen} />
    </>
  );
}
