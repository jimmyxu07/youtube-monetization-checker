"use client";

import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

export function ContactForm({ strings }: { strings: UiStrings }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email) {
      setStatus(strings.contactNeedEmail);
      return;
    }
    if (!message) {
      setStatus(strings.contactNeedMessage);
      return;
    }
    setBusy(true);
    setStatus(strings.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "").trim(),
          email,
          message,
          path: "/contact/",
        }),
      });
      if (!response.ok) throw new Error("store");
      setStatus(strings.contactSent);
      form.reset();
    } catch {
      setStatus(strings.contactFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="write-form" data-shipsite-contact="" onSubmit={onSubmit}>
      <label htmlFor="contact-name">{strings.contactName}</label>
      <input id="contact-name" name="name" type="text" autoComplete="name" />
      <label htmlFor="contact-email">{strings.contactEmail}</label>
      <input id="contact-email" name="email" type="email" autoComplete="email" required />
      <label htmlFor="contact-message">{strings.contactMessage}</label>
      <textarea id="contact-message" name="message" rows={6} required />
      <button type="submit" className="cta-fill" aria-busy={busy ? "true" : undefined}>
        {busy ? strings.contactSending : strings.contactSend}
      </button>
      <p data-shipsite-status="" role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
