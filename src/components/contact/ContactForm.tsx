"use client";

import { useState, type FormEvent } from "react";
import { services } from "@/lib/content";
import { siteConfig } from "@/lib/site";

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "");
    const company = String(data.get("company") ?? "");
    const email = String(data.get("email") ?? "");
    const phone = String(data.get("phone") ?? "");
    const service = String(data.get("service") ?? "");
    const message = String(data.get("message") ?? "");

    const subject = `Website inquiry — ${company || name}`;
    const body = [
      `Name: ${name}`,
      `Company: ${company}`,
      `Email: ${email}`,
      `Phone: ${phone}`,
      `Service of interest: ${service}`,
      "",
      message,
    ].join("\n");

    window.location.href = `mailto:${siteConfig.email}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    setSubmitted(true);
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="sm:col-span-1">
        <label htmlFor="name" className="text-sm font-medium text-navy">
          Full name *
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="mt-2 w-full rounded-md border border-navy/15 px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        />
      </div>
      <div className="sm:col-span-1">
        <label htmlFor="company" className="text-sm font-medium text-navy">
          Company
        </label>
        <input
          id="company"
          name="company"
          type="text"
          className="mt-2 w-full rounded-md border border-navy/15 px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        />
      </div>
      <div className="sm:col-span-1">
        <label htmlFor="email" className="text-sm font-medium text-navy">
          Email *
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="mt-2 w-full rounded-md border border-navy/15 px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        />
      </div>
      <div className="sm:col-span-1">
        <label htmlFor="phone" className="text-sm font-medium text-navy">
          Phone / WhatsApp
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          className="mt-2 w-full rounded-md border border-navy/15 px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="service" className="text-sm font-medium text-navy">
          Service of interest
        </label>
        <select
          id="service"
          name="service"
          className="mt-2 w-full rounded-md border border-navy/15 bg-white px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        >
          <option value="">Not sure yet</option>
          {services.map((s) => (
            <option key={s.slug} value={s.title}>
              {s.title}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="message" className="text-sm font-medium text-navy">
          How can we help? *
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          className="mt-2 w-full rounded-md border border-navy/15 px-4 py-3 text-sm text-navy outline-none focus:border-teal"
        />
      </div>
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="w-full rounded-md bg-teal px-6 py-3.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-teal-dark sm:w-auto"
        >
          Send Message
        </button>
        {submitted && (
          <p className="mt-4 text-sm text-teal-dark">
            Your email app should now open with your message ready to send. Prefer talking
            directly? Call or WhatsApp us using the details above.
          </p>
        )}
      </div>
    </form>
  );
}
