"use client";

import { useEffect, useRef } from "react";

const VIEW_W = 213.64;
const VIEW_H = 311.15;
const WIDTH = 32;
const HEIGHT = (WIDTH * VIEW_H) / VIEW_W;
const SCALE = VIEW_W / WIDTH;
// The carrot tip sits at the top-left of the artwork.
const HOTSPOT_X = 0.5;
const HOTSPOT_Y = 0.5;

const THEMED_SELECTOR = "[data-cursor-theme]";
const NATIVE_SELECTOR =
  'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
const DARK_MASK_ID = "cursor-dark-mask";
const LIGHT_MASK_ID = "cursor-light-mask";

const BODY =
  "m6.32,41.17l-3.4-13.62C1.17,20.54-1.44,6.87.98,1.12c.93-2.2,6.32-.8,9.04,1.1l10.29,7.16c9.72,7.85,18.55,16.25,27.38,25.22,16.89,17.14,32.76,34.81,48.62,53.1-1.67,4.45-4.41,8.1-7.33,11.94-5.26,6.93-12.14,11.47-19.84,16.32,13.23-3.46,23.88-12.31,30.97-23.97l10.19,12.01,23.39,28.96,10.07,12.72c-7.72,15.86-19.63,26.04-34.81,35.7,5.39-.91,9.81-3.64,14.3-6.17,9.97-6.47,17.87-13.77,23.85-24.51,7.62,8.33,18.16,25.74,18.12,35.54-.04,7.58-3.36,14.37-8.1,20.16-12.86,15.74-36.92,29.08-57.15,28.94-11.04-.07-18.36-5.23-24.41-14.34-4.01-6.05-7.41-12.32-10.31-18.96l-3.11-7.13-3.77-8.42-9.83-24.27c12.03-.31,22.74-3.58,32.43-9.9,3.75-2.45,7.13-4.83,9.91-8.18l-7.12,3.83c-11.2,6.03-23.52,9.4-36.29,8.98-.52-.02-1.15-.88-1.31-1.3l-4.36-11.17-16.42-44.99c6.12-1.18,12.04-1.81,17.59-4.25,5.25-2.32,10.37-4.89,14.05-9.78-10.85,4.92-20.96,10.31-32.94,8.97l-4.54-11.53L6.32,41.17Z";
const LEAVES =
  "m125.39,232.31c7.55-3.54,14.41-7.38,21.23-12.28,8.15,4.81,16.57,8.12,25.55,10.95,10.64,3.36,20.2,8.23,29.35,14.56l12.12,8.99c-14.21,4.57-30.31,4.17-43.12-4.29l-11.97-9.4-13.7-11.43,14.91,18.7,9.73,12.56c6.72,9.82,10.84,20.83,13.53,32.38,1.16,5.88,2.37,11.4,1.87,18.09-15.95-9.61-28.51-23.5-36.57-40.04-3.92-8.04-6.55-16.04-9.6-24.32-1.56-4.23-2.69-8.36-5-12.27l5.62,32.44c.6,3.46.21,6.88-.34,10.37-1.91,12.07-8.7,22.76-18.13,30.44l-1.66-18.92.36-13.32,3.55-21.9c1.43-7.05,1.84-13.88,2.28-21.33Z";

export function Cursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<SVGGElement>(null);
  const lightRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let teardown: (() => void) | null = null;

    const enable = () => {
      const root = rootRef.current;
      const dark = darkRef.current;
      const light = lightRef.current;
      if (!root || !dark || !light) return null;

      const html = document.documentElement;
      html.classList.add("has-custom-cursor");

      // A popover lives in the top layer, so the cursor can be raised
      // above modal dialogs (dispatch "cursor:raise" after showModal()).
      const raise = () => {
        try {
          if (root.matches(":popover-open")) root.hidePopover();
          root.showPopover();
        } catch {
          // Popover unsupported: the z-index keeps it above normal content.
        }
      };
      raise();

      let x = -100;
      let y = -100;
      let frame = 0;
      let visible = false;

      const setVisible = (next: boolean) => {
        if (next === visible) return;
        visible = next;
        root.dataset.visible = String(next);
      };

      // Each pixel shows one carrot: real colours over light areas,
      // white where the cursor box overlaps a dark region.
      const render = () => {
        const left = x - HOTSPOT_X;
        const top = y - HOTSPOT_Y;
        const right = left + WIDTH;
        const bottom = top + HEIGHT;

        // Dark areas paint the carrot white, light areas paint it back to its
        // real colours. Areas are painted in page order, so one that comes
        // later (a white popup on a black page, a black button on a white
        // gate) sits on top of the ones before it.
        const shapes: { shape: string; isDark: boolean }[] = [];
        document.querySelectorAll(THEMED_SELECTOR).forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.right <= left || r.left >= right || r.bottom <= top || r.top >= bottom) {
            return;
          }
          let shape: string;
          if (el.getAttribute("data-cursor-shape") === "circle") {
            const cx = (r.left + r.width / 2 - left) * SCALE;
            const cy = (r.top + r.height / 2 - top) * SCALE;
            shape = `<ellipse cx="${cx}" cy="${cy}" rx="${(r.width / 2) * SCALE}" ry="${(r.height / 2) * SCALE}"`;
          } else {
            const l = Math.max(left, r.left);
            const t = Math.max(top, r.top);
            const w = Math.min(right, r.right) - l;
            const h = Math.min(bottom, r.bottom) - t;
            shape = `<rect x="${(l - left) * SCALE}" y="${(t - top) * SCALE}" width="${w * SCALE}" height="${h * SCALE}"`;
          }
          shapes.push({ shape, isDark: el.getAttribute("data-cursor-theme") === "dark" });
        });
        const paint = (darkFill: string, lightFill: string) =>
          shapes
            .map(({ shape, isDark }) => `${shape} fill="${isDark ? darkFill : lightFill}"/>`)
            .join("");

        dark.innerHTML = paint("#fff", "#000");
        light.innerHTML = paint("#000", "#fff");
        root.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      };

      // Keep rendering briefly after any activity so shapes that are still
      // moving (hover transitions, smooth scroll) stay in sync.
      let activeUntil = 0;
      const tick = () => {
        frame = 0;
        render();
        if (performance.now() < activeUntil) frame = requestAnimationFrame(tick);
      };
      const schedule = (ms = 0) => {
        activeUntil = Math.max(activeUntil, performance.now() + ms);
        if (!frame) frame = requestAnimationFrame(tick);
      };
      const onScroll = () => schedule(150);
      const onTransition = () => schedule(700);

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        x = e.clientX;
        y = e.clientY;
        const target = e.target instanceof Element ? e.target : null;
        setVisible(!target?.closest(NATIVE_SELECTOR));
        schedule(700);
      };
      const hide = () => setVisible(false);

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true, capture: true });
      window.addEventListener("resize", onScroll);
      document.addEventListener("transitionrun", onTransition);
      document.addEventListener("transitionend", onTransition);
      window.addEventListener("blur", hide);
      html.addEventListener("mouseleave", hide);
      document.addEventListener("cursor:raise", raise);

      return () => {
        document.removeEventListener("cursor:raise", raise);
        try {
          root.hidePopover();
        } catch {
          // Not open, or popover unsupported.
        }
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("scroll", onScroll, { capture: true });
        window.removeEventListener("resize", onScroll);
        document.removeEventListener("transitionrun", onTransition);
        document.removeEventListener("transitionend", onTransition);
        window.removeEventListener("blur", hide);
        html.removeEventListener("mouseleave", hide);
        cancelAnimationFrame(frame);
        setVisible(false);
        html.classList.remove("has-custom-cursor");
      };
    };

    const sync = () => {
      teardown?.();
      teardown = finePointer.matches ? enable() : null;
    };

    sync();
    finePointer.addEventListener("change", sync);
    return () => {
      finePointer.removeEventListener("change", sync);
      teardown?.();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="cursor"
      data-visible="false"
      aria-hidden="true"
      popover="manual"
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        width={WIDTH}
        height={HEIGHT}
        focusable="false"
      >
        <defs>
          <mask
            id={DARK_MASK_ID}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={VIEW_W}
            height={VIEW_H}
          >
            <g ref={darkRef} fill="#fff" />
          </mask>
          <mask
            id={LIGHT_MASK_ID}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={VIEW_W}
            height={VIEW_H}
          >
            <rect width={VIEW_W} height={VIEW_H} fill="#fff" />
            <g ref={lightRef} fill="#000" />
          </mask>
        </defs>
        <g mask={`url(#${LIGHT_MASK_ID})`}>
          <path d={BODY} fill="#fb7f16" />
          <path d={LEAVES} fill="#54922c" />
        </g>
        <g mask={`url(#${DARK_MASK_ID})`} fill="#fff">
          <path d={BODY} />
          <path d={LEAVES} />
        </g>
      </svg>
    </div>
  );
}
