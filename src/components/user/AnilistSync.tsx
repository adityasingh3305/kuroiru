"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Loader2, LogOut, Upload } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  AnilistAuthError,
  fetchViewer,
  importRemoteList,
  oauthUrl,
  saveRemoteEntry,
} from "@/lib/anilist-client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const CLIENT_ID = process.env.NEXT_PUBLIC_ANILIST_CLIENT_ID;

export default function AnilistSync({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const token = useStore((s) => s.anilistToken);
  const user = useStore((s) => s.anilistUser);
  const setAnilist = useStore((s) => s.setAnilist);
  const mergeEntries = useStore((s) => s.mergeEntries);
  const clearPendingOp = useStore((s) => s.clearPendingOp);
  const syncError = useStore((s) => s.lastSyncError);

  const activeUser = token && user ? user : null;
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const connect = async () => {
    const t = input.trim();
    if (!t) return;
    setBusy("connect");
    setMsg(null);
    try {
      const u = await fetchViewer(t);
      if (!aliveRef.current) return;
      setAnilist(t, u);
      setInput("");
      setMsg(`Connected as ${u.name}`);
    } catch (e) {
      if (aliveRef.current) {
        setMsg(e instanceof Error ? `Could not connect: ${e.message}` : "Could not connect");
      }
    } finally {
      if (aliveRef.current) setBusy(null);
    }
  };

  const pull = async () => {
    if (!token || !user) return;
    setBusy("pull");
    setMsg(null);
    try {
      const entries = await importRemoteList(token, user.id);
      const updated = mergeEntries(entries);
      if (aliveRef.current) {
        setMsg(`Imported ${updated} new or updated entries (${entries.length} total on AniList)`);
      }
    } catch (e) {
      if (e instanceof AnilistAuthError) setAnilist(null, null);
      if (aliveRef.current) setMsg(e instanceof Error ? e.message : "Import failed");
    } finally {
      if (aliveRef.current) setBusy(null);
    }
  };

  const push = async () => {
    if (!token) return;
    setBusy("push");
    setMsg(null);
    const all = Object.values(useStore.getState().entries);
    let ok = 0;
    let failed = 0;
    for (let i = 0; i < all.length; i++) {
      if (!aliveRef.current) return;
      try {
        await saveRemoteEntry(token, all[i]);
        clearPendingOp(all[i].animeId);
        ok++;
      } catch (e) {
        if (e instanceof AnilistAuthError) {
          setAnilist(null, null);
          if (aliveRef.current) {
            setMsg(e.message);
            setBusy(null);
          }
          return;
        }
        failed++;
      }
      if (i < all.length - 1 && aliveRef.current) {
        await new Promise((r) => setTimeout(r, 2100)); // stay under 30 req/min rate limit
      }
    }
    if (!aliveRef.current) return;
    setBusy(null);
    setMsg(
      failed > 0
        ? `Pushed ${ok} entries (${failed} failed).`
        : `Pushed ${ok} entries to AniList.`,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto bg-card p-5 ring-border sm:w-full">
        <DialogHeader className="pr-7 text-left">
          <DialogTitle className="text-lg font-bold text-foreground">AniList sync</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            Your list is saved in this browser&apos;s local storage. Connect AniList to back it up
            and mirror every change to your AniList account in real time.
          </DialogDescription>
        </DialogHeader>

        <Separator className="bg-border/70" />

        {activeUser ? (
          <div className="space-y-3">
            <Card className="bg-secondary py-0 ring-border">
              <CardContent className="flex items-center gap-3 p-3">
                {activeUser.avatar && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeUser.avatar}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {activeUser.name}
                  </div>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "mt-1 h-4.5 px-1.5 text-[10px] font-medium",
                      syncError
                        ? "bg-dropped/15 text-dropped"
                        : "bg-watching/15 text-watching",
                    )}
                  >
                    {syncError ? "● Sync error" : "● Syncing live"}
                  </Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setAnilist(null, null)}
                  className="shrink-0 gap-1 border-border bg-card text-muted-foreground hover:border-primary hover:text-foreground"
                >
                  <LogOut className="size-3" /> Disconnect
                </Button>
              </CardContent>
            </Card>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                size="lg"
                disabled={!!busy}
                onClick={pull}
                className="h-10 gap-2 font-semibold"
              >
                {busy === "pull" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Download className="size-4" />
                )}
                {busy === "pull" ? "Importing…" : "Import list"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={!!busy}
                onClick={push}
                className="h-10 gap-2 border-border bg-background text-soft hover:border-primary hover:text-foreground"
              >
                {busy === "push" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Upload className="size-4" />
                )}
                {busy === "push" ? "Pushing…" : "Push local list"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {CLIENT_ID && (
              <a
                href={oauthUrl(CLIENT_ID)}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-10 w-full gap-2 font-semibold",
                )}
              >
                <ExternalLink className="size-4" /> Sign in with AniList
              </a>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="al-token" className="text-xs text-muted-foreground">
                Access token
              </Label>
              <Input
                id="al-token"
                type="password"
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Paste an AniList access token"
                className="h-10 border-border bg-background px-3 text-sm focus-visible:border-primary dark:bg-background"
              />
              <p className="pt-0.5 text-xs leading-relaxed text-dim">
                Create an API client in{" "}
                <a
                  className="text-primary underline underline-offset-2"
                  href="https://anilist.co/settings/developer"
                  target="_blank"
                  rel="noreferrer"
                >
                  AniList developer settings
                </a>
                . For manual token paste, set Redirect URL to{" "}
                <code className="rounded bg-secondary px-1 py-0.5 text-[11px] text-soft break-words">
                  https://anilist.co/api/v2/oauth/pin
                </code>
                . For one-click sign-in (
                <code className="rounded bg-secondary px-1 py-0.5 text-[11px] text-soft">NEXT_PUBLIC_ANILIST_CLIENT_ID</code>), set
                Redirect URL to your site&apos;s root URL.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={!!busy || !input.trim()}
              onClick={connect}
              className="h-10 w-full gap-2 border-border bg-background text-soft hover:border-primary hover:text-foreground"
            >
              {busy === "connect" && <Loader2 className="size-4 animate-spin" />}
              {busy === "connect" ? "Connecting…" : "Connect with token"}
            </Button>
          </div>
        )}

        {(msg || syncError) && (
          <div
            className={cn(
              "rounded-lg px-3 py-2 text-xs leading-relaxed",
              syncError && !msg ? "bg-dropped/15 text-dropped" : "bg-secondary text-soft",
            )}
          >
            {msg ?? syncError}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
