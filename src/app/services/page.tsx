import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/layout/PageHero";
import { IconArrowRight } from "@/components/icons";
import { services } from "@/lib/content";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Process engineering, quality management, standardization, continuous improvement, automation, IoT, and custom machine development for industrial operations.",
};

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Practical engineering, built for the shop floor"
        description="From a single-line diagnostic to a full plant transformation, our services combine industrial engineering fundamentals with modern automation and data — sized to the problem you actually have."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="flex flex-col gap-20">
            {services.map((service, index) => (
              <div
                key={service.slug}
                id={service.slug}
                className={`grid scroll-mt-24 grid-cols-1 items-start gap-10 lg:grid-cols-12 ${
                  index % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
                }`}
              >
                <div className="lg:col-span-5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-teal/10 text-teal">
                    <service.icon className="h-8 w-8" />
                  </div>
                  <h2 className="mt-6 font-heading text-2xl font-semibold tracking-tight text-navy md:text-3xl">
                    {service.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-charcoal/70">
                    {service.summary}
                  </p>
                  <div className="mt-8">
                    <Button href="/contact" variant="outline">
                      Discuss this service
                    </Button>
                  </div>
                </div>
                <div className="lg:col-span-7">
                  <ul className="grid grid-cols-1 gap-4 rounded-xl border border-navy/10 bg-light-gray p-8 sm:grid-cols-2">
                    {service.details.map((detail) => (
                      <li key={detail} className="flex items-start gap-3 text-sm text-charcoal/80">
                        <IconArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-teal py-20 text-white">
        <Container>
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-balance font-heading text-2xl font-semibold tracking-tight md:text-3xl">
                Not sure which service fits your problem?
              </h2>
              <p className="mt-3 text-white/85">
                Send us a few details about your process and we&apos;ll recommend where to start.
              </p>
            </div>
            <Button href="/contact" variant="outlineLight">
              Get a Recommendation
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
