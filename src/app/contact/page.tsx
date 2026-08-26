import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { PageHero } from "@/components/layout/PageHero";
import { ContactForm } from "@/components/contact/ContactForm";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with IndMeth by phone, WhatsApp, or email to discuss your process, quality, automation, or machine development project.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let's talk about your operation"
        description="Reach out by phone, WhatsApp, or the form below — we typically respond within one business day."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Eyebrow>Contact information</Eyebrow>
              <h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight text-navy">
                Direct lines
              </h2>

              <div className="mt-8 space-y-6">
                <a
                  href={`tel:${siteConfig.phoneE164}`}
                  className="flex items-start gap-4 rounded-xl border border-navy/10 p-5 transition-colors hover:border-teal/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M6.6 10.8c1.4 2.8 3.7 5.1 6.5 6.5l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.5.6.6 0 1 .4 1 1v3.6c0 .6-.4 1-1 1C10.5 21.1 2.9 13.5 2.9 4.2c0-.6.4-1 1-1H7.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.5.1.4 0 .8-.2 1l-2.2 2.1z" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50">
                      Call us
                    </span>
                    <span className="mt-1 block font-medium text-navy">{siteConfig.phoneDisplay}</span>
                  </span>
                </a>

                <a
                  href={siteConfig.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 rounded-xl border border-navy/10 p-5 transition-colors hover:border-teal/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <svg width="18" height="18" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
                      <path d="M16.02 3C9.4 3 4 8.4 4 15.02c0 2.22.6 4.3 1.66 6.09L4 29l8.06-1.62a12.9 12.9 0 0 0 3.96.62h.01c6.62 0 12.02-5.4 12.02-12.02C28.05 8.4 22.65 3 16.02 3z" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50">
                      WhatsApp
                    </span>
                    <span className="mt-1 block font-medium text-navy">{siteConfig.phoneDisplay}</span>
                  </span>
                </a>

                <a
                  href={`mailto:${siteConfig.email}`}
                  className="flex items-start gap-4 rounded-xl border border-navy/10 p-5 transition-colors hover:border-teal/40"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M3 6h18v12H3z"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                      <path d="M3 7l9 6 9-6" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50">
                      Email
                    </span>
                    <span className="mt-1 block font-medium text-navy">{siteConfig.email}</span>
                  </span>
                </a>

                <div className="rounded-xl border border-navy/10 p-5">
                  <span className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50">
                    Based in
                  </span>
                  <span className="mt-1 block font-medium text-navy">{siteConfig.address}</span>
                  <span className="mt-1 block text-sm text-charcoal/60">
                    On-site engagements available across Brazil.
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="rounded-2xl border border-navy/10 bg-light-gray p-8 md:p-10">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-navy">
                  Send us a message
                </h2>
                <p className="mt-2 text-sm text-charcoal/70">
                  Fill out the form and we&apos;ll route it to the right engineer.
                </p>
                <div className="mt-8">
                  <ContactForm />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
