"use client";

import {
  useEffect,
  useRef,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { burstFrom, diveInto } from "@/components/transitions/HoleTransition";
import { loadFilm } from "@/lib/introFilm";

/** Wraps the holes so a plain click falls into the hole instead of cutting to the page. */
export function HoleNav({ children }: { children: ReactNode }) {
  // Get the rabbit film ready for the burst a click plays, once the page is idle.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const warm = () => loadFilm("web").catch(() => {});
    // Safari has no requestIdleCallback; a short delay does the same job there.
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(warm, 1500);
    return () => clearTimeout(id);
  }, []);

  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>("a.hole");
    if (link && diveInto(link)) e.preventDefault();
  };

  // A rabbit leaps out of a hole as the pointer arrives on it (or the
  // keyboard focuses it). Moving within the same hole does not repeat it.
  const current = useRef<HTMLAnchorElement | null>(null);
  const arrive = (link: HTMLAnchorElement | null) => {
    if (link && link !== current.current) burstFrom(link);
    current.current = link;
  };
  const onPointerOver = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    arrive((e.target as Element).closest<HTMLAnchorElement>("a.hole"));
  };
  const onPointerOut = (e: PointerEvent<HTMLElement>) => {
    const next = (e.relatedTarget as Element | null)?.closest?.("a.hole") ?? null;
    if (!next) current.current = null;
  };
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if ((e.target as Element).matches(":focus-visible")) {
      arrive((e.target as Element).closest<HTMLAnchorElement>("a.hole"));
    }
  };

  return (
    <nav
      className="stage__holes"
      aria-label="Industries"
      onClickCapture={onClickCapture}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      onFocus={onFocus}
      onBlur={() => (current.current = null)}
    >
      {children}
    </nav>
  );
}
