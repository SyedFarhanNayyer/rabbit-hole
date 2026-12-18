"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { introState } from "@/lib/introState";
import { introFrames } from "@/lib/introFrames";
import { BURST, filmIfLoaded, loadFilm, pictureAt } from "@/lib/introFilm";

type Dive = (link: HTMLAnchorElement) => boolean;
type Burst = (link: HTMLAnchorElement) => void;
type Climb = (fromSlug: string) => boolean;

let activeDive: Dive | null = null;
let activeBurst: Burst | null = null;
let activeClimb: Climb | null = null;

/** Fall into the hole behind `link`. Returns false if the caller should navigate normally. */
export function diveInto(link: HTMLAnchorElement): boolean {
  return activeDive ? activeDive(link) : false;
}

/** Send a rabbit leaping out of the hole behind `link` (on hover or focus). */
export function burstFrom(link: HTMLAnchorElement) {
  activeBurst?.(link);
}

/** Climb back out of the hole for `fromSlug` to the homepage. Returns false to navigate normally. */
export function climbOut(fromSlug: string): boolean {
  return activeClimb ? activeClimb(fromSlug) : false;
}

const SPIN = 10;
const HOLE_DURATION = 1.05;
const MAX_DPR = 2;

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
    cx,
    cy,
    r: d.width / 2,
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
  const burstRef = useRef<HTMLCanvasElement>(null);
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

  const stopBurst = useRef<(() => void) | null>(null);

  /**
   * Play one rabbit leaping out of the intro film's hole, scaled and placed
   * so its hole sits exactly on the disc. The film is white where it is
   * empty and is multiplied onto the page, so only the rabbit shows: the
   * film is seen through a slice around a single rabbit. A circle can name
   * its direction (data-leap: left, right, up or down); otherwise discs in the
   * top row send it over the top and discs in the bottom row under the
   * bottom, to whichever side has room. Does nothing until the film has loaded.
   */
  const playBurst = useCallback((link: HTMLAnchorElement) => {
    const canvas = burstRef.current;
    const disc = link.querySelector(".hole__disc");
    const images = filmIfLoaded("web");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !disc || run.current.busy || reducedMotion()) return;
    if (!images) {
      loadFilm("web").catch(() => {});
      return;
    }
    stopBurst.current?.();
    const box = disc.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const r = box.width / 2;
    const film = introFrames.web;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const k = r / BURST.radius;
    const length = (BURST.to - BURST.from + 1) / film.fps;

    const deg = Math.PI / 180;
    const half = 22.5 * deg;

    // Top row over the top, bottom row under the bottom; then whichever
    // side has room: walk each path out from the disc and count the steps
    // that land on another disc or off the screen. On a tie, head toward
    // the middle of the screen.
    const discs = [...document.querySelectorAll(".hole__disc")].map((el) => el.getBoundingClientRect());
    const middle = discs.reduce((sum, d) => sum + d.top + d.height / 2, 0) / discs.length;
    const below = cy > middle;
    const others = discs.filter(
      (d) => Math.abs(d.left + d.width / 2 - cx) > 1 || Math.abs(d.top + d.height / 2 - cy) > 1,
    );
    const blocked = (angle: number) => {
      let hits = 0;
      for (let step = 1.3; step <= 4; step += 0.3) {
        const x = cx + Math.cos(angle * deg) * r * step;
        const y = cy + Math.sin(angle * deg) * r * step;
        if (x < 0 || x > w || y < 0 || y > h) hits++;
        else if (others.some((d) => Math.hypot(x - (d.left + d.width / 2), y - (d.top + d.height / 2)) < d.width / 2 + r * 0.35)) hits++;
      }
      return hits;
    };
    const leap = link.dataset.leap;
    const down = leap === "down" || (leap !== "up" && below);
    const toLeft = down ? BURST.downLeft : BURST.upLeft;
    const toRight = down ? BURST.downRight : BURST.upRight;
    const left = blocked(toLeft);
    const right = blocked(toRight);
    const goLeft = left === right ? cx > w / 2 : left < right;
    const heading =
      leap === "left" ? BURST.left : leap === "right" ? BURST.right : goLeft ? toLeft : toRight;
    const centre = heading * deg;

    let shown = 0;
    const start = performance.now();
    const tick = () => {
      const f = BURST.from + ((performance.now() - start) / 1000) * film.fps;
      const picture = pictureAt(film, Math.min(f, BURST.to));
      if (picture === shown) return;
      shown = picture;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, Math.hypot(w, h), centre - half, centre + half);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(images[picture - 1], cx - BURST.x * k, cy - BURST.y * k, film.width * k, film.height * k);
      ctx.restore();
    };
    const stop = () => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(canvas);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      gsap.set(canvas, { clearProps: "opacity" });
      if (stopBurst.current === stop) stopBurst.current = null;
    };
    stopBurst.current = stop;

    gsap.set(canvas, { opacity: 1 });
    tick();
    gsap.ticker.add(tick);
    // The rabbit fades as it reaches the end of its leap.
    gsap.to(canvas, { opacity: 0, duration: 0.35, ease: "power1.in", delay: length * 0.75, onComplete: stop });
  }, []);

  useEffect(() => {
    activeBurst = playBurst;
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

      // A rabbit still mid-leap would not follow the zoom; let it vanish.
      const canvas = burstRef.current;
      if (stopBurst.current && canvas) {
        gsap.killTweensOf(canvas);
        gsap.to(canvas, { opacity: 0, duration: 0.2, onComplete: () => stopBurst.current?.() });
      }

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
      activeBurst = null;
      activeClimb = null;
    };
  }, [router, surface, emerge, playBurst]);

  useEffect(() => {
    const state = run.current;
    if (!state.target || pathname !== state.target) return;
    if (state.direction === "up") emerge();
    else surface();
  }, [pathname, surface, emerge]);

  return (
    <>
      <canvas ref={burstRef} className="hole-burst" aria-hidden="true" />
      <div ref={veilRef} className="hole-veil" aria-hidden="true" hidden />
    </>
  );
}
