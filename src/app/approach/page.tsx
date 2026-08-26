import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/layout/PageHero";
import { IconArrowRight } from "@/components/icons";
import { processSteps } from "@/lib/content";

export const metadata: Metadata = {
  title: "Approach",
  description:
    "IndMeth's four-stage methodology: Diagnose, Design, Implement, and Sustain — a disciplined process for engineering better methods on the shop floor.",
};

const stageDetails: Record<string, string[]> = {
  Diagnose: [
    "On-site process mapping and time studies",
    "Data collection: cycle time, downtime, quality, cost",
    "Root-cause analysis of losses and bottlenecks",
    "A prioritized opportunity assessment",
  ],
  Design: [
    "Target process and layout design",
    "Standards, work instructions, and control plans",
    "Technology and automation specification",
    "Business case and implementation roadmap",
  ],
  Implement: [
    "Pilot deployment and on-floor testing",
    "Operator training and change management",
    "Equipment commissioning and integration",
    "Full rollout with go-live support",
  ],
  Sustain: [
    "KPI dashboards and daily management routines",
    "Internal audit and standard-ownership handover",
    "Post-implementation review",
    "Ongoing improvement cadence",
  ],
};

export default function ApproachPage() {
  return (
    <>
      <PageHero
        eyebrow="Approach"
        title="A disciplined method, adapted to your operation"
        description="We don't apply a generic playbook. We follow the same rigorous four-stage process on every engagement, then size the depth of each stage to the problem in front of us."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="flex flex-col gap-16">
            {processSteps.map((step, index) => (
              <div
                key={step.number}
                className={`grid grid-cols-1 items-center gap-10 lg:grid-cols-12 ${
                  index % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
                }`}
              >
                <div className="lg:col-span-5">
                  <span className="font-heading text-sm font-semibold text-teal">
                    Stage {step.number}
                  </span>
                  <div className="mt-4 flex h-14 w-14 items-center justify-center rounded-lg bg-navy text-teal">
                    <step.icon className="h-7 w-7" />
                  </div>
                  <h2 className="mt-6 font-heading text-2xl font-semibold tracking-tight text-navy md:text-3xl">
                    {step.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-charcoal/70">
                    {step.description}
                  </p>
                </div>
                <div className="lg:col-span-7">
                  <ul className="grid grid-cols-1 gap-4 rounded-xl border border-navy/10 bg-light-gray p-8 sm:grid-cols-2">
                    {stageDetails[step.title]?.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm text-charcoal/80">
                        <IconArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="bg-navy py-20 text-white">
        <Container>
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <Eyebrow tone="white">Start with a diagnostic</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-2xl font-semibold tracking-tight md:text-3xl">
                Most engagements start with Stage 1
              </h2>
              <p className="mt-3 text-white/75">
                A focused diagnostic gives you a clear, data-backed view of where the
                opportunity is — before committing to a full project.
              </p>
            </div>
            <Button href="/contact" variant="outlineLight">
              Request a Diagnostic
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
