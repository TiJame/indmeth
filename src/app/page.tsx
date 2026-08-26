import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { BlueprintGrid, DiagonalAccent, FactorySkyline } from "@/components/ui/Blueprint";
import { IconArrowRight } from "@/components/icons";
import { services, processSteps, industries, values, insights } from "@/lib/content";
import { siteConfig } from "@/lib/site";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy pb-28 pt-16 text-white md:pb-40 md:pt-24">
        <BlueprintGrid />
        <DiagonalAccent className="right-0 top-0 h-full w-1/3" />
        <FactorySkyline />
        <Container className="relative">
          <div className="max-w-2xl">
            <Eyebrow tone="white">Industrial Engineering Consultancy</Eyebrow>
            <h1 className="mt-6 text-balance font-heading text-4xl font-semibold leading-[1.1] tracking-tight md:text-6xl">
              Better methods.
              <br />
              <span className="text-teal">Stronger</span> results.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 md:text-lg">
              {siteConfig.description}
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Button href="/services">
                Explore Our Services
                <IconArrowRight />
              </Button>
              <Button href={`tel:${siteConfig.phoneE164}`} variant="outlineLight">
                Talk to an Engineer
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Capability strip */}
      <section className="border-b border-navy/10 bg-light-gray py-8">
        <Container>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-center text-xs font-semibold uppercase tracking-[0.18em] text-navy/60 md:justify-between">
            <span>Lean &amp; Six Sigma</span>
            <span>ISO Quality Systems</span>
            <span>Industrial Automation</span>
            <span>IIoT &amp; Data</span>
            <span>Custom Machine Design</span>
          </div>
        </Container>
      </section>

      {/* Services */}
      <section className="py-24 md:py-32">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <Eyebrow>What we do</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
                End-to-end industrial engineering services
              </h2>
            </div>
            <Link
              href="/services"
              className="group inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-teal"
            >
              View all services
              <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div
                key={service.slug}
                className="group rounded-xl border border-navy/10 bg-white p-8 transition-all hover:-translate-y-1 hover:border-teal/30 hover:shadow-xl hover:shadow-navy/5"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal/10 text-teal">
                  <service.icon />
                </div>
                <h3 className="mt-6 font-heading text-lg font-semibold text-navy">{service.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{service.summary}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Approach */}
      <section className="bg-light-gray py-24 md:py-32">
        <Container>
          <div className="max-w-xl">
            <Eyebrow>How we work</Eyebrow>
            <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              A disciplined, four-stage method
            </h2>
            <p className="mt-4 text-base leading-relaxed text-charcoal/70">
              Every engagement follows the same rigor, whether we&apos;re fixing one line or
              redesigning a plant.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {processSteps.map((step) => (
              <div key={step.number} className="relative rounded-xl bg-white p-8">
                <span className="font-heading text-sm font-semibold text-teal">{step.number}</span>
                <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-lg bg-navy text-teal">
                  <step.icon />
                </div>
                <h3 className="mt-5 font-heading text-lg font-semibold text-navy">{step.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{step.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <Button href="/approach" variant="outline">
              See our full methodology
            </Button>
          </div>
        </Container>
      </section>

      {/* Values */}
      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-2">
            <div>
              <Eyebrow>Why IndMeth</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
                Engineering that holds up after we leave the plant
              </h2>
              <p className="mt-5 text-base leading-relaxed text-charcoal/70">
                We&apos;re not consultants who hand over a report. We design methods with your
                operators, validate them on the line, and leave your team equipped to keep
                improving.
              </p>
              <div className="mt-8">
                <Button href="/about" variant="outline">
                  About IndMeth
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {values.map((value) => (
                <div key={value.title} className="border-l-2 border-teal pl-5">
                  <h3 className="font-heading text-base font-semibold text-navy">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal/70">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* Industries */}
      <section className="bg-navy py-24 text-white md:py-32">
        <Container>
          <div className="max-w-xl">
            <Eyebrow tone="white">Industries we serve</Eyebrow>
            <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight md:text-4xl">
              Methodology adapted to your sector
            </h2>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
            {industries.map((industry) => (
              <div
                key={industry}
                className="rounded-lg border border-white/10 bg-white/5 px-5 py-6 text-sm font-medium"
              >
                {industry}
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Insights preview */}
      <section className="py-24 md:py-32">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <Eyebrow>Insights</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
                Field notes from the plant floor
              </h2>
            </div>
            <Link
              href="/insights"
              className="group inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-teal"
            >
              All insights
              <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {insights.map((post) => (
              <Link
                key={post.slug}
                href={`/insights/${post.slug}`}
                className="group flex flex-col rounded-xl border border-navy/10 p-8 transition-all hover:-translate-y-1 hover:border-teal/30 hover:shadow-xl hover:shadow-navy/5"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                  {post.category}
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-navy">{post.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-charcoal/70">{post.excerpt}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-teal">
                  Read more
                  <IconArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="bg-teal py-20 text-white">
        <Container>
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-balance font-heading text-2xl font-semibold tracking-tight md:text-3xl">
                Ready to engineer a better process?
              </h2>
              <p className="mt-3 text-white/85">
                Tell us about your operation — we&apos;ll tell you where the opportunity is.
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button href="/contact" variant="outlineLight">
                Contact Us
              </Button>
              <Button href={siteConfig.whatsappUrl} className="bg-navy hover:bg-navy-light">
                WhatsApp Us
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
