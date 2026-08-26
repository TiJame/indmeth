import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/layout/PageHero";
import { IconArrowRight } from "@/components/icons";
import { insights } from "@/lib/content";

export const metadata: Metadata = {
  title: "Insights",
  description:
    "Practical notes on process engineering, standardization, quality, and industrial automation from the IndMeth team.",
};

export default function InsightsPage() {
  return (
    <>
      <PageHero
        eyebrow="Insights"
        title="Field notes from the plant floor"
        description="Practical thinking on process engineering, standardization, quality, and automation — grounded in how manufacturing operations actually run."
      />

      <section className="py-24 md:py-32">
        <Container>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {insights.map((post) => (
              <Link
                key={post.slug}
                href={`/insights/${post.slug}`}
                className="group flex flex-col rounded-xl border border-navy/10 p-8 transition-all hover:-translate-y-1 hover:border-teal/30 hover:shadow-xl hover:shadow-navy/5"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                  {post.category}
                </span>
                <h2 className="mt-4 font-heading text-lg font-semibold text-navy">{post.title}</h2>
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
    </>
  );
}
