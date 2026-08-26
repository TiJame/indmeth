import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/layout/PageHero";
import { values } from "@/lib/content";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "IndMeth — Industry + Methodology. An industrial engineering consultancy dedicated to designing better methods and delivering measurable results on the shop floor.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Us"
        title="Industry + Methodology, engineered together"
        description="IndMeth exists at the intersection of two disciplines: deep industrial know-how and rigorous methodology. Our name says exactly what we do."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Eyebrow>Our mission</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
                Better methods, engineered for real production floors
              </h2>
            </div>
            <div className="space-y-6 text-base leading-relaxed text-charcoal/70 lg:col-span-7">
              <p>
                IndMeth was founded on a simple observation: most operational problems in
                industry aren&apos;t solved by more effort — they&apos;re solved by better
                method. A clearer process, a standard that actually gets followed, a machine
                built for the job it&apos;s doing, or a sensor that finally shows what&apos;s
                really happening on the line.
              </p>
              <p>
                We work as an extension of your engineering and operations team: mapping how
                work really happens today, designing the process, standard, or piece of
                equipment that should replace it, and staying on the floor until the change is
                proven — not just proposed.
              </p>
              <p>
                Our approach draws on established industrial engineering, quality, and
                continuous improvement disciplines, combined with practical automation and IoT
                so decisions are backed by real production data instead of assumptions.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-light-gray py-24 md:py-32">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>What we believe</Eyebrow>
            <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              The principles behind every engagement
            </h2>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2">
            {values.map((value) => (
              <div key={value.title} className="rounded-xl bg-white p-8">
                <h3 className="font-heading text-lg font-semibold text-navy">{value.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-charcoal/70">{value.description}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>How we&apos;re structured</Eyebrow>
              <h2 className="mt-4 text-balance font-heading text-3xl font-semibold tracking-tight text-navy md:text-4xl">
                A focused team of industrial and mechanical engineers
              </h2>
              <p className="mt-5 text-base leading-relaxed text-charcoal/70">
                IndMeth engagements are led by engineers who spend time on the floor, not behind
                a desk. We bring in specialized expertise — automation, quality systems, machine
                design — as each project requires, so you get the right depth without paying for
                a large standing team.
              </p>
              <div className="mt-8">
                <Button href="/contact">Work with us</Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                "Process & Industrial Engineering",
                "Quality & Compliance",
                "Automation & IoT",
                "Mechanical & Machine Design",
              ].map((discipline) => (
                <div
                  key={discipline}
                  className="flex h-32 items-center rounded-xl border border-navy/10 bg-white p-5 text-sm font-semibold text-navy"
                >
                  {discipline}
                </div>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
