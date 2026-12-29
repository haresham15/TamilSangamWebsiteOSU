"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";
import { shouldDismiss } from "@/lib/swipeDismiss";
import { FOCUSABLE_SELECTOR, nextTrapTarget } from "@/lib/focusTrap";
import { Eyebrow } from "@/components/muttram/Eyebrow";

export interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  /** Visible title. When omitted, pass `ariaLabel` instead. */
  title?: React.ReactNode;
  tamilTitle?: string;
  eyebrow?: string;
  ariaLabel?: string;
  /** ivory = reading/forms, dark = Sangam-deep showcase, media = photo/video lightbox. */
  tone?: "ivory" | "dark" | "media";
  size?: "sm" | "md" | "lg" | "xl" | "full";
  /** Sits on the bottom edge, for small screens. A pull down on its header closes it. */
  sheet?: boolean;
  /** Extra header content (e.g. actions) rendered beside the title. */
  headerAction?: React.ReactNode;
  closeLabel?: string;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const noSubscribe = () => () => {};
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Points the panel's scale at the control that opened it, so it grows out of that control. */
function setOrigin(panel: HTMLElement, trigger: HTMLElement | null) {
  if (!trigger || trigger === document.body) return;
  const from = trigger.getBoundingClientRect();
  // Layout offsets, not the bounding box: the entrance scale is already applied to that.
  const left = (window.innerWidth - panel.offsetWidth) / 2;
  const top = (window.innerHeight - panel.offsetHeight) / 2;
  panel.style.transformOrigin = `${from.left + from.width / 2 - left}px ${from.top + from.height / 2 - top}px`;
}

const SIZE = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
  full: "max-w-[min(96vw,1600px)]",
} as const;

const TONE = {
  ivory: {
    panel: "bg-bg-ivory/95 text-ink-earth border border-accent-zari/30",
    header: "bg-transparent",
    title: "text-ink-earth",
    tamil: "text-brand-purple",
    eyebrow: "light" as const,
    close: "text-ink-umber hover:text-brand-purple",
  },
  dark: {
    panel: "bg-transparent text-ink-alabaster",
    header: "bg-transparent",
    title: "text-ink-alabaster",
    tamil: "text-brand-lavender",
    eyebrow: "dark" as const,
    close: "text-accent-zari hover:text-ink-alabaster",
  },
  media: {
    panel: "bg-transparent text-ink-alabaster",
    header: "bg-transparent",
    title: "text-ink-alabaster",
    tamil: "text-brand-lavender",
    eyebrow: "dark" as const,
    close: "text-accent-zari hover:text-ink-alabaster",
  },
};

/**
 * DialogShell — the single modal/lightbox shell.
 * Portal, labelled role="dialog", focus trap, focus restore, scroll lock, Escape (fires once),
 * backdrop click, visible 48px close button, 100dvh-safe height, reduced-motion aware.
 */
export function DialogShell({
  open,
  onClose,
  title,
  tamilTitle,
  eyebrow,
  ariaLabel,
  tone = "ivory",
  size = "md",
  sheet = false,
  headerAction,
  closeLabel = "Close",
  className = "",
  bodyClassName = "",
  children,
}: DialogShellProps) {
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const t = TONE[tone];
  const swipe = useDragControls();
  // A link can open straight into a dialog. The server renders none, so the first client render must match.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    if (open && !sheet && panelRef.current) setOrigin(panelRef.current, document.activeElement as HTMLElement | null);
  }, [open, sheet]);

  // Scroll lock only; Escape is handled below so it fires exactly once.
  useModalScrollLock(open);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (first ?? panel).focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      const target = nextTrapTarget(items, document.activeElement as HTMLElement | null, e.shiftKey);
      if (target) {
        e.preventDefault();
        target.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown, true);
      restoreRef.current?.focus?.();
    };
  }, [open]);

  if (!hydrated) return null;

  const hasHeader = Boolean(title || eyebrow || headerAction);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          // Fixed to the screen: shared-element moves inside it must ignore the page scroll.
          layoutRoot={sheet}
          className={`fixed inset-0 z-[100] flex justify-center ${sheet ? "items-end" : "items-center p-4 sm:p-8"}`}
        >
          <motion.div
            aria-hidden="true"
            className="sangam-curtain touch-none overscroll-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.18 } }}
            transition={{ duration: reduced ? 0 : 0.24 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            aria-label={title ? undefined : ariaLabel}
            tabIndex={-1}
            initial={{ opacity: 0, scale: reduced || sheet ? 1 : 0.95 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: reduced ? 0 : 0.28, ease: EASE_OUT } }}
            exit={
              sheet
                ? { opacity: reduced ? 0 : 1, y: reduced ? 0 : window.innerHeight, transition: { duration: reduced ? 0 : 0.24, ease: EASE_OUT } }
                : { opacity: 0, scale: reduced ? 1 : 0.95, transition: { duration: reduced ? 0 : 0.18, ease: EASE_OUT } }
            }
            drag={sheet ? "y" : false}
            dragListener={false}
            dragControls={swipe}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.9 }}
            onDragEnd={(_, info) => {
              if (shouldDismiss(info.offset.y, info.velocity.y)) onClose();
            }}
            className={`relative z-10 flex w-full flex-col overflow-hidden outline-none ${
              sheet
                ? "max-h-[92dvh] rounded-t-2xl pb-[env(safe-area-inset-bottom)]"
                : `max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-4rem)] ${tone === "ivory" ? "sangam-chamfer" : ""}`
            } ${SIZE[size]} ${t.panel} ${className}`.trim()}
          >
            {hasHeader ? (
              <>
                <div
                  data-swipe-handle={sheet || undefined}
                  onPointerDown={(e) => {
                    if (sheet && e.pointerType === "touch" && !(e.target as Element).closest("button, a")) swipe.start(e);
                  }}
                  className={`relative flex items-start gap-4 px-5 py-4 sm:px-7 sm:py-5 ${sheet ? "touch-none pt-7" : ""} ${t.header}`}
                >
                  {sheet && <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-accent-bronze/50" />}
                  <div className="min-w-0 flex-1 space-y-1">
                    {eyebrow && <Eyebrow tone={t.eyebrow}>{eyebrow}</Eyebrow>}
                    {title && (
                      <h2 id={titleId} className={`font-serif text-2xl leading-tight sm:text-3xl ${t.title}`}>
                        {title}
                      </h2>
                    )}
                    {tamilTitle && (
                      <p lang="ta" className={`font-tamil text-base leading-[1.6] ${t.tamil}`}>
                        {tamilTitle}
                      </p>
                    )}
                  </div>
                  {headerAction}
                  <CloseButton label={closeLabel} onClose={onClose} className={t.close} />
                </div>
                <div className="sangam-hairline shrink-0" aria-hidden="true" />
              </>
            ) : (
              <CloseButton
                label={closeLabel}
                onClose={onClose}
                className={`absolute right-3 top-3 z-20 ${t.close}`}
              />
            )}
            <div data-lenis-prevent className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function CloseButton({ label, onClose, className }: { label: string; onClose: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className={`sangam-bracket inline-flex h-12 shrink-0 items-center justify-center gap-1.5 px-3 font-mono text-xs uppercase tracking-[0.16em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari cursor-pointer ${className}`}
    >
      <span>ESC / CLOSE</span>
      <X className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
