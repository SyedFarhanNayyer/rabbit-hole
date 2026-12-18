"use client";

import type { MouseEvent, ReactNode } from "react";
import { diveInto } from "@/components/transitions/HoleTransition";

/** Wraps the holes so a plain click falls into the hole instead of cutting to the page. */
export function HoleNav({ children }: { children: ReactNode }) {
  const onClickCapture = (e: MouseEvent<HTMLElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>("a.hole");
    if (link && diveInto(link)) e.preventDefault();
  };

  return (
    <nav className="stage__holes" aria-label="Industries" onClickCapture={onClickCapture}>
      {children}
    </nav>
  );
}
