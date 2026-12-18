"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { introState } from "@/lib/introState";

type Dive = (link: HTMLAnchorElement) => boolean;
type Climb = (fromSlug: string) => boolean;

let activeDive: Dive | null = null;
let activeClimb: Climb | null = null;

/** Fall into the hole behind `link`. Returns false if the caller should navigate normally. */
export function diveInto(link: HTMLAnchorElement): boolean {
  return activeDive ? activeDive(link) : false;
}

/** Climb back out of the hole for `fromSlug` to the homepage. Returns false to navigate normally. */
export function climbOut(fromSlug: string): boolean {
  return activeClimb ? activeClimb(fromSlug) : false;
}

const SPIN = 10;
const HOLE_DURATION = 1.05;

function coverRadius(x: number, y: number) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Everything needed to frame the homepage stage on one hole. */
function holeShot(link: HTMLAnchorElement) {
  const disc = link.querySelector<SVGGraphicsElement>(".hole__disc");
  const stage = link.closest<HTMLElement>(".stage");
  const home = link.closest<HTMLElement>(".home");
  if (!disc || !stage || !home) return null;

  const d = disc.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const cx = d.left + d.width / 2;
  const cy = d.top + d.height / 2;
  // Fade the label's wrapper, not the label, so its hover transform stays clean.
  const fading = [
    ...home.querySelectorAll(".home__title, .home__trail"),
    link.querySelector(".hole__swing"),
  ].filter((el): el is Element => el !== null);

  return {
    home,
    stage,
    fading,
    origin: `${cx - s.left}px ${cy - s.top}px`,
    // Scale at which the disc covers the whole screen.
    scale: (coverRadius(cx, cy) / (d.width / 2)) * 1.06,
  };
}

/**
 * Persistent layer that moves a visitor through the holes.
 * Down: the scene rushes in around the clicked disc until it fills the
 * screen, the route changes in the dark, then light opens on the new page.
 * Up: the page sinks away into the dark, then the homepage pulls back out
 * of the same hole until the whole scene is in view.
 */
export function HoleTransition() {
  const veilRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const run = useRef<{
    target: string | null;
    direction: "down" | "up";
    fromSlug: string | null;
    busy: boolean;
    reset: (() => void) | null;
    failsafe: number;
  }>({ target: null, direction: "down", fromSlug: null, busy: false, reset: null, failsafe: 0 });

  /** Wait until the new route has painted under the veil, then tidy the old one. */
  const afterPaint = useCallback((next: () => void) => {
    const state = run.current;
    window.clearTimeout(state.failsafe);
    state.target = null;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        state.reset?.();
        state.reset = null;
        next();
      }),
    );
  }, []);

  const surface = useCallback(() => {
    const veil = veilRef.current;
    const state = run.current;
    if (!veil) return;

    afterPaint(() => {
      const page = document.querySelector("main");
      // The page lands from a slight over-scale; keep scrollbars out of it.
      const root = document.documentElement;
      root.style.overflow = "hidden";
      const radius = coverRadius(window.innerWidth / 2, window.innerHeight / 2) + 2;

      gsap
        .timeline({
          onComplete: () => {
            veil.hidden = true;
            if (page) gsap.set(page, { clearProps: "transform" });
            root.style.overflow = "";
            state.busy = false;
          },
        })
        .fromTo(veil, { "--r": "0px" }, { "--r": `${radius}px`, duration: 1.2, ease: "expo.inOut" })
        .fromTo(page, { scale: 1.08 }, { scale: 1, duration: 1.4, ease: "expo.out" }, 0.25);
    });
  }, [afterPaint]);

  const emerge = useCallback(() => {
    const veil = veilRef.current;
    const state = run.current;
    if (!veil) return;
    const slug = state.fromSlug;

    afterPaint(() => {
      const link = document.querySelector<HTMLAnchorElement>(`a.hole[href="/${slug}"]`);
      const shot = link ? holeShot(link) : null;
      const root = document.documentElement;

      if (!shot) {
        veil.hidden = true;
        state.busy = false;
        return;
      }

      // Start deep in the hole (the disc fills the screen, so it matches the
      // black veil), then pull back out of it.
      root.style.overflow = "hidden";
      gsap.set(shot.stage, { transformOrigin: shot.origin, scale: shot.scale, rotation: SPIN });
      gsap.set(shot.fading, { opacity: 0 });
      veil.hidden = true;

      gsap
        .timeline({
          onComplete: () => {
            gsap.set([shot.stage, ...shot.fading], { clearProps: "all" });
            root.style.overflow = "";
            state.busy = false;
          },
        })
        .to(shot.stage, { scale: 1, rotation: 0, duration: HOLE_DURATION + 0.2, ease: "power4.out" }, 0)
        .to(shot.fading, { opacity: 1, duration: 0.6, ease: "power2.out" }, 0.55);
    });
  }, [afterPaint]);

  useEffect(() => {
    activeDive = (link) => {
      const state = run.current;
      const veil = veilRef.current;
      const href = link.getAttribute("href");
      const shot = holeShot(link);

      if (!veil || !href || !shot || reducedMotion()) return false;
      if (state.busy) return true;
      state.busy = true;
      state.direction = "down";
      state.target = href;
      router.prefetch(href);

      shot.home.style.pointerEvents = "none";

      const tl = gsap
        .timeline()
        .set(shot.stage, { transformOrigin: shot.origin })
        .to(shot.fading, { opacity: 0, duration: 0.4, ease: "power2.in" }, 0)
        .to(shot.stage, { scale: shot.scale, rotation: SPIN, duration: HOLE_DURATION, ease: "power4.in" }, 0.05)
        .add(() => {
          gsap.set(veil, { "--r": "0px" });
          veil.hidden = false;
          router.push(href);
          // Never leave the visitor in the dark if the route is slow.
          state.failsafe = window.setTimeout(surface, 4000);
        });

      state.reset = () => {
        tl.kill();
        gsap.set([shot.stage, ...shot.fading], { clearProps: "all" });
        shot.home.style.pointerEvents = "";
      };
      return true;
    };

    activeClimb = (fromSlug) => {
      const state = run.current;
      const veil = veilRef.current;
      const page = document.querySelector<HTMLElement>("main");
      if (!veil || !page || reducedMotion()) return false;
      if (state.busy) return true;
      state.busy = true;
      state.direction = "up";
      state.fromSlug = fromSlug;
      state.target = "/";
      // Coming home this way replaces the intro.
      introState.played = true;
      router.prefetch("/");

      const rows = [...page.querySelectorAll(".deal")].reverse();
      const header = page.querySelector(".industry__header");
      const leaving = [...rows, header].filter((el): el is Element => el !== null);
      page.style.pointerEvents = "none";

      // The page sinks away bottom row first, leaving only the dark.
      const tl = gsap
        .timeline()
        // The rows' CSS entrance holds their final state and would override the fade.
        .set(rows, { animation: "none" }, 0)
        .to(rows, { y: 60, opacity: 0, duration: 0.5, ease: "power2.in", stagger: 0.07 }, 0)
        .to(header, { opacity: 0, duration: 0.4, ease: "power2.in" }, 0.15)
        .add(() => {
          gsap.set(veil, { "--r": "0px" });
          veil.hidden = false;
          router.push("/");
          state.failsafe = window.setTimeout(emerge, 4000);
        });

      state.reset = () => {
        tl.kill();
        gsap.set(leaving, { clearProps: "all" });
        page.style.pointerEvents = "";
      };
      return true;
    };

    return () => {
      activeDive = null;
      activeClimb = null;
    };
  }, [router, surface, emerge]);

  useEffect(() => {
    const state = run.current;
    if (!state.target || pathname !== state.target) return;
    if (state.direction === "up") emerge();
    else surface();
  }, [pathname, surface, emerge]);

  return <div ref={veilRef} className="hole-veil" aria-hidden="true" hidden />;
}
