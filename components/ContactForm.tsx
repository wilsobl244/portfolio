"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { checkMessage, LONGEST, type Message } from "@/content/message";
import { contact } from "@/content/site";
import { Go } from "./Go";

type State = "ready" | "sending" | "sent" | "off" | "busy" | "failed";
const FIELDS = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "message", label: "Message" },
] as const;

const mailto = (m: Message) =>
  `mailto:${contact.email}?subject=${encodeURIComponent(`Hello from ${m.name}`)}&body=${encodeURIComponent(`${m.message}\n\n${m.name}\n${m.email}`)}`;

/** Sends me a message through /api/contact. If that can't be done, it hands the message to the visitor's own email app. */
export function ContactForm() {
  const id = useId();
  const [state, setState] = useState<State>("ready");
  const [errors, setErrors] = useState<Partial<Message>>({});
  const [written, setWritten] = useState<Message | null>(null);
  const thanks = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);

  // the button that had the focus is gone
  useEffect(() => {
    if (state === "sent") thanks.current?.focus();
  }, [state]);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const { message, errors } = checkMessage(values);
    setErrors(errors);
    const first = FIELDS.find((f) => errors[f.name]);
    if (first) {
      setState("ready");
      form.current?.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
      return;
    }
    setWritten(message);
    setState("sending");
    try {
      const answer = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...message, website: values.website }),
      });
      const { code } = await answer.json();
      setState(code === "sent" || code === "off" || code === "busy" ? code : "failed");
    } catch {
      setState("failed"); // offline
    }
  };

  if (state === "sent" && written)
    return (
      <div className="letter letter-sent" ref={thanks} tabIndex={-1} role="status">
        <svg viewBox="0 0 64 64" aria-hidden>
          <circle cx="32" cy="32" r="29" />
          <path pathLength={1} d="M20 33.500l8.500 8.500L45 24" />
        </svg>
        <h3>Thank you, {written.name}!</h3>
        <p>Your message is on its way. I’ll write back to {written.email}.</p>
        <button className="line-link" type="button" onClick={() => setState("ready")}>
          Send another message
        </button>
      </div>
    );

  return (
    <form className="letter" ref={form} onSubmit={send} noValidate>
      {FIELDS.map((f) => {
        const error = errors[f.name];
        const shared = {
          id: `${id}-${f.name}`,
          name: f.name,
          required: true,
          maxLength: LONGEST[f.name],
          "aria-invalid": !!error,
          "aria-describedby": error ? `${id}-${f.name}-error` : undefined,
          onChange: () => error && setErrors((all) => ({ ...all, [f.name]: undefined })),
        };
        return (
          <div className="letter-field" key={f.name}>
            <label htmlFor={shared.id}>{f.label}</label>
            {f.name === "message" ? <textarea {...shared} rows={5} /> : <input {...shared} type={f.type} autoComplete={f.autoComplete} />}
            {error && (
              <p className="letter-error" id={`${id}-${f.name}-error`}>
                {error}
              </p>
            )}
          </div>
        );
      })}
      {/* a trap for robots: hidden from people and screen readers */}
      <div className="letter-trap" aria-hidden>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button className="cta-btn" aria-disabled={state === "sending"}>
        <span>{state === "sending" ? "Sending…" : "Send message"}</span> <Go />
      </button>
      <div className="letter-note" role="status">
        {(state === "off" || state === "failed" || state === "busy") && written && (
          <p>
            {state === "busy" ? "That’s a lot of messages in a short time." : "I couldn’t send that from here."} Your message is still in the
            form.{" "}
            <a href={mailto(written)}>Send it with your email app</a>
          </p>
        )}
      </div>
    </form>
  );
}
