"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const dialogStack: symbol[] = [];
let scrollLockCount = 0;
let prevBodyOverflow = "";

/**
 * Accessible modal plumbing shared across AnimeModal, AnilistSync, and ConfirmDialog:
 * - Stacked Escape handling (only the topmost dialog closes)
 * - Focus trapping and focus restoration on close
 * - Reference-counted body scroll lock (safe for nested dialogs)
 */
export function useDialog(
  dialogRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  options?: { open?: boolean; initialFocusRef?: RefObject<HTMLElement | null> },
) {
  const open = options?.open ?? true;
  const initialFocusRef = options?.initialFocusRef;

  useEffect(() => {
    if (!open) return;

    const id = Symbol("dialog");
    dialogStack.push(id);

    if (scrollLockCount === 0) {
      prevBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    scrollLockCount++;

    const prevFocus = document.activeElement as HTMLElement | null;
    (initialFocusRef?.current ?? dialogRef.current)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== id) return;

      if (e.key === "Escape") {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) {
          t.blur();
          e.stopPropagation();
          return;
        }
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      const idx = dialogStack.lastIndexOf(id);
      if (idx !== -1) dialogStack.splice(idx, 1);

      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = prevBodyOverflow;
      }
      prevFocus?.focus();
    };
  }, [open, dialogRef, initialFocusRef, onClose]);
}
