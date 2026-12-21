"use client";

import { useEffect, useId, useState, type FormEvent } from "react";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INVESTOR_TYPES = [
  "Family Office",
  "Exited Founder",
  "Venture Capital",
  "Growth Private Equity",
  "Syndicated Fund",
] as const;

type Errors = { name?: string; email?: string; investorType?: string };
type Phase = "form" | "hiding" | "thanks";

/** How long the circle takes to zoom away before the thank-you note shows. */
const HIDE_MS = 750;

function validate(data: FormData): Errors {
  const errors: Errors = {};
  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  if (!name) errors.name = "Please enter your name.";
  else if (name.length > 120) errors.name = "Name is too long.";
  if (!email) errors.email = "Please enter your email.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Please enter a valid email.";
  if (!data.getAll("investorType").length) errors.investorType = "Please select at least one option.";
  return errors;
}

/**
 * The investor form: a black circle with its own round Submit button below.
 * Not sent anywhere yet: a valid entry zooms the circle away and shows the
 * thank-you note in its place.
 */
export function LeadForm() {
  const id = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [phase, setPhase] = useState<Phase>("form");

  useEffect(() => {
    if (phase !== "hiding") return;
    const timer = window.setTimeout(() => setPhase("thanks"), HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next = validate(data);
    setErrors(next);
    const first = (["name", "email", "investorType"] as const).find((key) => next[key]);
    if (first) {
      const field = form.querySelector<HTMLInputElement>(`[name="${first}"]`);
      field?.focus();
      return;
    }
    // Spam trap: bots fill the hidden field; they get the same thank-you.
    form.reset();
    setPhase("hiding");
  };

  const invalid = Boolean(errors.name || errors.email || errors.investorType);

  return (
    <>
      {phase !== "thanks" && (
        <form
          className={phase === "hiding" ? "lead__form is-hiding" : "lead__form"}
          onSubmit={submit}
          noValidate
          aria-label="Investor sign-up"
        >
          <div className="lead__trap" aria-hidden="true">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <div className="lead__circle" data-cursor-theme="dark" data-cursor-shape="circle">
            <div className="lead__inner">
              <label className={errors.name ? "lead__field has-error" : "lead__field"}>
                <span className="lead__label">Name</span>
                <input
                  className="lead__input"
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={120}
                  required
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={`${id}-name-error`}
                />
                <span id={`${id}-name-error`} className="lead__error">
                  {errors.name}
                </span>
              </label>
              <label className={errors.email ? "lead__field has-error" : "lead__field"}>
                <span className="lead__label">Email</span>
                <input
                  className="lead__input"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={`${id}-email-error`}
                />
                <span id={`${id}-email-error`} className="lead__error">
                  {errors.email}
                </span>
              </label>
              <fieldset
                className={errors.investorType ? "lead__checks has-error" : "lead__checks"}
                aria-describedby={`${id}-type-error`}
              >
                <legend className="lead__sr">Investor type</legend>
                {INVESTOR_TYPES.map((type) => (
                  <label key={type} className="lead__check">
                    <input type="checkbox" name="investorType" value={type} />
                    <span className="lead__dot" aria-hidden="true" />
                    <span className="lead__check-label">{type}</span>
                  </label>
                ))}
                <span id={`${id}-type-error`} className="lead__error">
                  {errors.investorType}
                </span>
              </fieldset>
              <div className="lead__status" role="status" aria-live="polite">
                {invalid ? "Please fix the errors above." : ""}
              </div>
            </div>
          </div>
          <button
            type="submit"
            className="lead__button lead__submit"
            data-cursor-theme="dark"
            data-cursor-shape="circle"
          >
            Submit
          </button>
        </form>
      )}
      <div className={phase === "thanks" ? "lead__thanks is-visible" : "lead__thanks"} aria-hidden={phase !== "thanks"}>
        <p role={phase === "thanks" ? "status" : undefined}>Thank you! We’ll be in touch shortly.</p>
      </div>
    </>
  );
}
