"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

// Lives for the life of the loaded page: a refresh or a new visit plays the
// intro again, while coming back from an industry page (client navigation)
// goes straight to the homepage.
let introPlayed = false;

/**
 * Homepage entrance: a point of light opens out of the black, the title
 * rises, the holes open one by one and their labels slide round the arc.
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
    if (reduceMotion || introPlayed) {
      // Skip straight to the page; footprints start almost at once.
      document.documentElement.dataset.introSeen = "";
      veil.hidden = true;
      return;
    }

    const title = home.querySelector<HTMLElement>(".home__title");
    const discs = home.querySelectorAll<SVGCircleElement>(".hole__disc");
    const labels = home.querySelectorAll<SVGTextElement>(".hole__label");
    if (!title) return;

    const split = SplitText.create(title, { type: "chars", mask: "chars" });
    const openTo = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 2;
    const dot = Math.min(window.innerWidth, window.innerHeight) * 0.025;

    home.classList.add("is-intro");

    const finish = () => {
      home.classList.remove("is-intro");
      gsap.set([...discs, ...labels], { clearProps: "all" });
      // GSAP pins an SVG transform-origin; hand it back to the stylesheet.
      [...discs, ...labels].forEach((el) => el.style.removeProperty("transform-origin"));
      split.revert();
      veil.hidden = true;
      introPlayed = true;
    };

    gsap
      .timeline({ defaults: { ease: "expo.out" }, onComplete: finish })
      .set(veil, { "--r": "0px" })
      .to(veil, { "--r": `${dot}px`, duration: 0.5, ease: "power3.out" }, 0.15)
      .to(veil, { "--r": `${openTo}px`, duration: 1.2, ease: "expo.inOut" }, "+=0.2")
      .from(split.chars, { yPercent: 110, duration: 1, stagger: 0.03 }, "-=0.5")
      .from(
        discs,
        { scale: 0, transformOrigin: "50% 50%", duration: 1.1, stagger: 0.08 },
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
