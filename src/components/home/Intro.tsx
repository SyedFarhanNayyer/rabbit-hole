"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { introState } from "@/lib/introState";

/**
 * Homepage entrance: a ball of light drops in from the top-left, bounces to
 * rest in the middle and opens out of the black; then the title rises, the
 * holes open one by one and their labels slide round the arc.
 * Plays on every page load; skipped when returning from another page and
 * for reduced motion.
 */
export function Intro() {
  const veilRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const veil = veilRef.current;
    const home = veil?.closest<HTMLElement>(".home");
    if (!veil || !home) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || introState.played) {
      // Skip straight to the page; footprints start almost at once.
      document.documentElement.dataset.introSeen = "";
      veil.hidden = true;
      return;
    }

    const title = home.querySelector<HTMLElement>(".home__title");
    // Animate the wrappers, never the disc/label themselves, so the
    // hover transforms on the inner shapes are left untouched.
    const discs = home.querySelectorAll<SVGGElement>(".hole__pop");
    const labels = home.querySelectorAll<SVGGElement>(".hole__swing");
    if (!title) return;

    const split = SplitText.create(title, { type: "chars", mask: "chars" });
    const w = window.innerWidth;
    const h = window.innerHeight;
    const openTo = Math.hypot(w, h) / 2 + 2;
    const ball = Math.max(10, Math.min(w, h) * 0.022);

    home.classList.add("is-intro");

    const finish = () => {
      home.classList.remove("is-intro");
      gsap.set([...discs, ...labels], { clearProps: "all" });
      split.revert();
      veil.hidden = true;
      introState.played = true;
    };

    gsap
      .timeline({ defaults: { ease: "expo.out" }, onComplete: finish })
      .set(veil, { "--r": `${ball}px`, "--x": `${-ball}px`, "--y": `${-ball}px` })
      // Drop: drift across while falling, bouncing on an invisible floor at mid-height.
      .to(veil, { "--x": `${w / 2}px`, duration: 1.6, ease: "power2.out" }, 0.2)
      .to(veil, { "--y": `${h / 2}px`, duration: 1.6, ease: "bounce.out" }, 0.2)
      .to(veil, { "--r": `${openTo}px`, duration: 1.2, ease: "expo.inOut" }, "+=0.15")
      .from(split.chars, { yPercent: 110, duration: 1, stagger: 0.03 }, "-=0.5")
      .from(
        discs,
        { scale: 0, svgOrigin: "150 150", duration: 1.1, stagger: 0.08 },
        "<0.1",
      )
      .from(
        labels,
        { rotation: 40, opacity: 0, svgOrigin: "150 150", duration: 1.3, stagger: 0.08 },
        "<0.25",
      );
  });

  return <div ref={veilRef} className="intro-veil" aria-hidden="true" />;
}
