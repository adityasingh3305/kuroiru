"use client";

import { X } from "lucide-react";
import AnimeDetailView from "./AnimeDetailView";
import { useAnimeModal } from "./useOpenAnime";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function AnimeModal({ id }: { id: number }) {
  const { close } = useAnimeModal();

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 block h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-y-auto rounded-none border-0 bg-background p-0 ring-0 sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-2rem)] sm:max-w-5xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:ring-1 sm:ring-border"
      >
        <DialogTitle className="sr-only">Anime details</DialogTitle>
        <DialogDescription className="sr-only">
          Detailed information, episodes, relations, staff, themes, and watchlist controls.
        </DialogDescription>
        <Button
          type="button"
          variant="secondary"
          size="icon-lg"
          onClick={close}
          aria-label="Close"
          className="fixed right-3 top-3 z-30 rounded-full border border-white/15 bg-background/80 text-foreground shadow-lg backdrop-blur-md transition-transform hover:rotate-90 hover:bg-background active:scale-90 sm:absolute"
        >
          <X className="size-4" />
        </Button>
        <AnimeDetailView id={id} inModal />
      </DialogContent>
    </Dialog>
  );
}
