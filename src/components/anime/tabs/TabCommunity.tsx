"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Send } from "lucide-react";
import { timeAgo } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BlurFade } from "@/components/ui/blur-fade";

interface Comment {
  id: string;
  author: string;
  body: string;
  createdAt: number;
}

const MAX_COMMENTS = 100;
const commentsKey = (animeId: number) => `kuroiru-comments-${animeId}`;

function isValidComment(c: unknown): c is Comment {
  if (!c || typeof c !== "object") return false;
  const obj = c as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.author === "string" &&
    typeof obj.body === "string" &&
    typeof obj.createdAt === "number" &&
    Number.isFinite(obj.createdAt)
  );
}

function readComments(animeId: number): Comment[] {
  try {
    const raw = localStorage.getItem(commentsKey(animeId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isValidComment) : [];
  } catch {
    return [];
  }
}

function writeComments(animeId: number, list: Comment[]) {
  try {
    localStorage.setItem(commentsKey(animeId), JSON.stringify(list.slice(0, MAX_COMMENTS)));
    return true;
  } catch {
    return false;
  }
}

/** Comments are stored in this browser's localStorage (no server database). */
export default function TabCommunity({ animeId }: { animeId: number }) {
  const [loaded, setLoaded] = useState<{ animeId: number; list: Comment[] } | null>(null);
  const [body, setBody] = useState("");
  const [author, setAuthor] = useState(() =>
    typeof window !== "undefined" ? (localStorage.getItem("kuroiru-name") ?? "") : "",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setLoaded({ animeId, list: readComments(animeId) });
    }, 0);
    return () => clearTimeout(id);
  }, [animeId]);

  const comments = loaded?.animeId === animeId ? loaded.list : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim().slice(0, 1000);
    if (!text) return;
    const name = author.trim().slice(0, 40) || "Anonymous";
    const comment: Comment = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      author: name,
      body: text,
      createdAt: Date.now(),
    };
    const next = [comment, ...readComments(animeId)];
    if (!writeComments(animeId, next)) {
      setError("Couldn't save your comment. Browser storage may be full.");
      return;
    }
    try {
      localStorage.setItem("kuroiru-name", author.trim().slice(0, 40));
    } catch {
      /* ignore */
    }
    setError(null);
    setLoaded({ animeId, list: next.slice(0, MAX_COMMENTS) });
    setBody("");
  };

  return (
    <div className="space-y-5">
      <Card className="bg-card py-0 ring-border">
        <CardContent className="p-3 sm:p-4">
          <form onSubmit={submit} className="space-y-2.5">
            <Input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              maxLength={40}
              placeholder="Display name (optional)"
              aria-label="Display name"
              className="h-9 w-full border-border bg-background px-3 text-sm placeholder:text-dim focus-visible:border-primary dark:bg-background sm:w-64"
            />
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Share your thoughts (no spoilers!)…"
              aria-label="Comment"
              className="min-h-24 w-full resize-y border-border bg-background p-3 text-sm placeholder:text-dim focus-visible:border-primary dark:bg-background"
            />
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-xs text-dim tabular-nums">{body.length}/1000</span>
              <Button
                type="submit"
                size="lg"
                disabled={!body.trim()}
                className="gap-2 px-4 font-semibold"
              >
                <Send className="size-3.5" />
                Post
              </Button>
            </div>
            {error && <p className="text-xs text-dropped">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {comments === null ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : comments.length === 0 ? (
        <Card className="bg-card py-0 ring-border">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            <MessageSquare className="mx-auto mb-2 size-6 text-dim" />
            No comments yet — start the discussion.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {comments.map((c) => (
            <li key={c.id}>
              <BlurFade duration={0.22} offset={6} blur="3px">
                <Card className="bg-card py-0 ring-border">
                  <CardContent className="p-3">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-primary">{c.author}</span>
                      <span className="shrink-0 text-dim">{timeAgo(c.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-line break-words text-sm text-soft">{c.body}</p>
                  </CardContent>
                </Card>
              </BlurFade>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
