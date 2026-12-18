"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { climbOut } from "@/components/transitions/HoleTransition";

/** "Back to home" that climbs back out of the hole this page was reached through. */
export function BackHome({ fromSlug }: { fromSlug: string }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (climbOut(fromSlug)) e.preventDefault();
  };

  return (
    <Link href="/" className="industry__back" onClick={onClick}>
      Back to home
    </Link>
  );
}
