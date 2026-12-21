"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { introState } from "@/lib/introState";
import { introFrames } from "@/lib/introFrames";
import { loadFilm, pictureAt } from "@/lib/introFilm";
import { LeadForm } from "@/components/home/LeadForm";

const MAX_DPR = 2;
/** The form appears at this share of the film, as the hole opens up. */
const LEAD_AT = 0.55;

/** How the Enter gate first appears: already in place, or dropped in as a ball. */
export type IntroEntrance = "gate" | "drop";

/**
 * Homepage entrance. An Enter gate (the brand ring turning around a black
 * hole) waits for a click; then a rabbit runs in, dives into the hole and a
 * ring of rabbits bursts back out. The black hole then grows into a circle
 * holding the investor form, over a looping kaleidoscope of rabbits, with a
 * Deals button on the right. Deals opens the homepage: the title rises, the
 * holes open and their labels slide round.
 * With the "drop" entrance, the gate arrives first as a black ball that
 * falls in from the top-left, bounces to rest in the middle and grows into
 * the Enter button, with the ring fading in around it.
 * Plays on every page load; skipped when returning from another page and
 * for reduced motion.
 */
export function Intro({ entrance = "gate" }: { entrance?: IntroEntrance }) {
  const gateRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enterRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const leadRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);
  const dealsRef = useRef<HTMLButtonElement>(null);

  useGSAP(() => {
    const gate = gateRef.current;
    const canvas = canvasRef.current;
    const enter = enterRef.current;
    const lead = leadRef.current;
    const loop = loopRef.current;
    const deals = dealsRef.current;
    const home = gate?.closest<HTMLElement>(".home");
    if (!gate || !canvas || !enter || !lead || !loop || !deals || !home) return;
    const root = document.documentElement;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || introState.played) {
      // Skip straight to the page; footprints start almost at once.
      root.dataset.introSeen = "";
      gate.hidden = true;
      return;
    }

    const name = window.innerWidth < window.innerHeight ? "mobile" : "web";
    const set = introFrames[name];
    const frames = loadFilm(name);
    frames.catch(() => {});
    // The loop that plays behind the form starts loading straight away.
    loop.src = `/loop/${name}.mp4`;
    loop.preload = "auto";

    // The homepage entrance, held until the rabbits are out.
    const title = home.querySelector<HTMLElement>(".home__title");
    // Animate the wrappers, never the disc/label themselves, so the
    // hover transforms on the inner shapes are left untouched.
    const discs = home.querySelectorAll<SVGGElement>(".hole__pop");
    const labels = home.querySelectorAll<SVGGElement>(".hole__swing");
    const split = title ? SplitText.create(title, { type: "chars", mask: "chars" }) : null;
    home.classList.add("is-intro");
    // While the gate is up, the page behind it is out of reach (Tab, clicks,
    // screen readers), so Enter is the only way in.
    const behind = [...home.children].filter((el): el is HTMLElement => el !== gate);
    behind.forEach((el) => (el.inert = true));

    const finish = () => {
      home.classList.remove("is-intro");
      gsap.set([...discs, ...labels], { clearProps: "all" });
      split?.revert();
      introState.played = true;
    };

    const reveal = gsap
      .timeline({ paused: true, defaults: { ease: "expo.out" }, onComplete: finish })
      .from(split?.chars ?? [], { yPercent: 110, duration: 1, stagger: 0.03 }, 0.1)
      .from(discs, { scale: 0, svgOrigin: "150 150", duration: 1.1, stagger: 0.08 }, 0.2)
      .from(
        labels,
        { rotation: 40, opacity: 0, svgOrigin: "150 150", duration: 1.3, stagger: 0.08 },
        0.45,
      );

    const ctx = canvas.getContext("2d");
    let images: HTMLImageElement[] = [];
    let shown = 0;

    const draw = (picture: number) => {
      const img = images[picture - 1];
      if (!ctx || !img) return;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      // Fill the screen, cropping the artwork's edges (like background-size: cover).
      const scale = Math.max(w / set.width, h / set.height);
      const dw = set.width * scale;
      const dh = set.height * scale;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      shown = picture;
    };
    const redraw = () => shown && draw(shown);
    window.addEventListener("resize", redraw);

    const handOff = () => {
      // Deals: the loop fades and the homepage opens underneath.
      root.dataset.introSeen = "";
      behind.forEach((el) => (el.inert = false));
      reveal.play();
      gsap.to(gate, {
        opacity: 0,
        duration: 0.7,
        ease: "power2.out",
        onComplete: () => {
          gate.hidden = true;
          loop.pause();
          window.removeEventListener("resize", redraw);
        },
      });
    };

    // Partway through the film (as the hole opens into the kaleidoscope)
    // the form circle zooms out of it; CSS runs the fade and the zoom.
    let byKeyboard = false;
    let leadShown = false;
    const showLead = () => {
      if (leadShown) return;
      leadShown = true;
      lead.hidden = false;
      // Let the hidden state paint first so the transition runs.
      requestAnimationFrame(() => requestAnimationFrame(() => lead.classList.add("is-visible")));
      if (byKeyboard) {
        window.setTimeout(() => lead.querySelector<HTMLInputElement>('input[name="name"]')?.focus(), 700);
      }
    };

    // The film's last picture is the loop's first, so the loop takes over
    // with a straight cut as soon as it can play.
    const startLoop = () => {
      gate.classList.add("is-lead");
      loop.addEventListener("playing", () => gsap.set(loop, { opacity: 1 }), { once: true });
      loop.play().catch(() => {});
    };

    const play = () => {
      gate.classList.add("is-playing");
      const start = performance.now();
      const reveal = set.end * LEAD_AT;
      const tick = () => {
        const f = ((performance.now() - start) / 1000) * set.fps;
        if (f >= reveal) showLead();
        if (f >= set.end) {
          gsap.ticker.remove(tick);
          startLoop();
          return;
        }
        const picture = pictureAt(set, f);
        if (picture !== shown) draw(picture);
      };
      draw(pictureAt(set, 0));
      gsap.ticker.add(tick);
    };

    // The drop: the button starts as a small ball off the top-left corner.
    let ready = true;
    const ring = ringRef.current;
    if (entrance === "drop" && ring) {
      ready = false;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ball = Math.max(20, Math.min(w, h) * 0.044);
      const size = enter.offsetWidth;
      gsap.set(enter, { x: -w / 2 - ball, y: -h / 2 - ball, scale: ball / size, color: "rgb(255 255 255 / 0)" });
      // Fade only: the ring's spin lives in CSS, and its own opacity
      // transition would otherwise ease it out instead of hiding it at once.
      gsap.set(ring, { opacity: 0, transition: "none" });
      gate.classList.remove("gate--drop");

      gsap
        .timeline({
          onComplete: () => {
            gsap.set(enter, { clearProps: "transform,color" });
            gsap.set(ring, { clearProps: "opacity,transition" });
            ready = true;
          },
        })
        // Drift across while falling, bouncing on an invisible floor at mid-height.
        .to(enter, { x: 0, duration: 1.6, ease: "power2.out" }, 0.2)
        .to(enter, { y: 0, duration: 1.6, ease: "bounce.out" }, 0.2)
        // At rest, the ball grows into the gate and the ring gathers round it.
        .to(enter, { scale: 1, duration: 0.8, ease: "expo.inOut" }, "+=0.15")
        .to(enter, { color: "rgb(255 255 255 / 1)", duration: 0.4, ease: "power1.out" }, "-=0.2")
        .to(ring, { opacity: 1, duration: 1, ease: "power2.out" }, "<-0.1");
    }

    let started = false;
    const onEnter = () => {
      if (started || !ready) return;
      started = true;
      byKeyboard = enter.matches(":focus-visible");
      // Gone from view; keep it out of reach too.
      enter.inert = true;
      gate.classList.add("is-loading");
      frames
        .then((loaded) => {
          images = loaded;
          gate.classList.remove("is-loading");
          play();
        })
        .catch(() => {
          // Without the animation, go straight to the form.
          gate.classList.remove("is-loading");
          gate.classList.add("is-playing");
          showLead();
          startLoop();
        });
    };
    enter.addEventListener("click", onEnter);

    let leaving = false;
    const onDeals = () => {
      if (leaving) return;
      leaving = true;
      handOff();
    };
    deals.addEventListener("click", onDeals);

    return () => {
      behind.forEach((el) => (el.inert = false));
      enter.removeEventListener("click", onEnter);
      deals.removeEventListener("click", onDeals);
      loop.pause();
      window.removeEventListener("resize", redraw);
    };
  }, { dependencies: [entrance] });

  return (
    <div
      ref={gateRef}
      className={entrance === "drop" ? "gate gate--drop" : "gate"}
      data-cursor-theme="light"
    >
      <canvas ref={canvasRef} className="gate__film" aria-hidden="true" />
      <svg ref={ringRef} className="gate__ring" viewBox="0 0 300 300" aria-hidden="true" focusable="false">
        <defs>
          <path id="gate-ring-path" d="M 150,150 m -120,0 a 120,120 0 1,1 240,0 a 120,120 0 1,1 -240,0" />
        </defs>
        <text>
          <textPath href="#gate-ring-path" startOffset="50%" textAnchor="middle">
            Rabbit Hole Ventures
          </textPath>
        </text>
      </svg>
      <button
        ref={enterRef}
        type="button"
        className="gate__enter"
        data-cursor-theme="dark"
        data-cursor-shape="circle"
      >
        Enter
      </button>
      <div ref={leadRef} className="lead" data-cursor-theme="dark" hidden>
        <video ref={loopRef} className="lead__film" muted loop playsInline preload="none" aria-hidden="true" />
        <LeadForm />
        <button
          ref={dealsRef}
          type="button"
          className="lead__button lead__deals"
          data-cursor-theme="light"
          data-cursor-shape="circle"
        >
          Deals
        </button>
      </div>
    </div>
  );
}
