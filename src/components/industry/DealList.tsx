"use client";

import { useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { gsap } from "@/lib/gsap";
import { accessCopy, type Deal } from "@/lib/deals";

type Errors = { name?: string; email?: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function DealList({ deals }: { deals: Deal[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [deal, setDeal] = useState<Deal | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const closing = useRef(false);

  const open = (next: Deal, e: MouseEvent<HTMLButtonElement>) => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel) return;

    // Render the deal's content before measuring the panel for the reveal.
    flushSync(() => {
      setDeal(next);
      setErrors({});
      setSentTo(null);
    });
    dialog.showModal();
    document.dispatchEvent(new Event("cursor:raise"));

    if (reducedMotion()) return;
    // Open as a circle from the click (keyboard: row centre), clamped onto the
    // panel so the reveal starts at once, and sized to reach its far corner.
    const rect = e.currentTarget.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const clickX = e.clientX || rect.left + rect.width / 2;
    const clickY = e.clientY || rect.top + rect.height / 2;
    const x = Math.min(Math.max(clickX - p.left, 0), p.width);
    const y = Math.min(Math.max(clickY - p.top, 0), p.height);
    const radius = Math.max(
      Math.hypot(x, y),
      Math.hypot(p.width - x, y),
      Math.hypot(x, p.height - y),
      Math.hypot(p.width - x, p.height - y),
    );
    const at = `${x}px ${y}px`;
    gsap.fromTo(
      panel,
      { clipPath: `circle(0px at ${at})` },
      {
        clipPath: `circle(${radius + 1}px at ${at})`,
        duration: 0.75,
        ease: "power3.inOut",
        clearProps: "clipPath",
      },
    );
    gsap.fromTo(dialog, { "--scrim": 0 }, { "--scrim": 1, duration: 0.5, ease: "power2.out" });
  };

  const close = () => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel || closing.current) return;
    if (reducedMotion()) {
      dialog.close();
      return;
    }
    closing.current = true;
    gsap
      .timeline({
        onComplete: () => {
          dialog.close();
          gsap.set([panel, dialog], { clearProps: "all" });
          closing.current = false;
        },
      })
      .to(panel, { opacity: 0, y: 16, duration: 0.3, ease: "power2.in" }, 0)
      .to(dialog, { "--scrim": 0, duration: 0.3, ease: "power2.in" }, 0);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();

    const next: Errors = {};
    if (!name) next.name = "Enter your name.";
    if (!email) next.email = "Enter your email address.";
    else if (!EMAIL_PATTERN.test(email)) next.email = "Enter an email address like name@company.com.";
    setErrors(next);

    if (next.name || next.email) {
      form.querySelector<HTMLInputElement>(next.name ? "#deal-name" : "#deal-email")?.focus();
      return;
    }
    // Not connected to a service yet: the request is only confirmed on screen.
    setSentTo(email);
  };

  const copy = deal ? accessCopy[deal.access] : null;

  return (
    <>
      <ul className="deals">
        {deals.map((item, i) => (
          <li key={item.slug} className="deal" style={{ "--i": i } as CSSProperties}>
            <button type="button" className="deal__button" onClick={(e) => open(item, e)}>
              <span className="deal__name">{item.name}</span>
              <span className="deal__meta">
                {item.category} . {item.location}
              </span>
              <span className="deal__access">{accessCopy[item.access].tag}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="access"
        aria-labelledby="access-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div ref={panelRef} className="access__panel" data-cursor-theme="light">
          <button type="button" className="access__close" onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>

          {deal && copy && (
            <>
              <p className="access__deal">
                {deal.name}
                <span>
                  {deal.category} . {deal.location}
                </span>
              </p>

              {sentTo ? (
                <div className="access__done" role="status">
                  <h2 id="access-title" className="access__title">
                    {copy.done}
                  </h2>
                  <p className="access__body">
                    Thanks. We&apos;ll be in touch at <strong>{sentTo}</strong>.
                  </p>
                  <button type="button" className="access__submit" onClick={close}>
                    Back to deals
                  </button>
                </div>
              ) : (
                <form className="access__form" onSubmit={submit} noValidate>
                  <h2 id="access-title" className="access__title">
                    {copy.title}
                  </h2>
                  <p className="access__body">{copy.body}</p>

                  <div className="field">
                    <label htmlFor="deal-name">Name</label>
                    <input
                      id="deal-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      aria-invalid={errors.name ? true : undefined}
                      aria-describedby={errors.name ? "deal-name-error" : undefined}
                    />
                    {errors.name && (
                      <p id="deal-name-error" className="field__error">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="deal-email">Email</label>
                    <input
                      id="deal-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      aria-invalid={errors.email ? true : undefined}
                      aria-describedby={errors.email ? "deal-email-error" : undefined}
                    />
                    {errors.email && (
                      <p id="deal-email-error" className="field__error">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <button type="submit" className="access__submit">
                    {copy.submit}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
