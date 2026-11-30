"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDanger = confirmVariant === "danger";

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent className="overflow-hidden bg-card p-0 ring-border sm:max-w-[400px]">
        <div
          className={cn(
            "h-[3px] w-full",
            isDanger
              ? "bg-gradient-to-r from-dropped to-red-500"
              : "bg-gradient-to-r from-primary to-watching",
          )}
        />
        <div className="p-5">
          <AlertDialogHeader className="place-items-start text-left">
            <AlertDialogTitle className="text-base font-semibold text-foreground">
              {title}
            </AlertDialogTitle>
            <AlertDialogDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {message}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-5 -mx-0 -mb-0 grid grid-cols-2 gap-2.5 border-t border-border/60 bg-transparent px-0 pb-0 pt-4 sm:flex sm:flex-row sm:justify-end">
            <AlertDialogCancel
              variant="outline"
              size="lg"
              onClick={onCancel}
              className="h-10 border-border bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {cancelLabel}
            </AlertDialogCancel>
            <AlertDialogAction
              variant={isDanger ? "destructive" : "default"}
              size="lg"
              onClick={onConfirm}
              className={cn(
                "h-10 font-semibold",
                isDanger &&
                  "border border-dropped/40 bg-dropped/15 text-dropped hover:bg-dropped/25",
              )}
            >
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
