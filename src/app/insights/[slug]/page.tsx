import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { BlueprintGrid, DiagonalAccent } from "@/components/ui/Blueprint";
import { IconArrowRight } from "@/components/icons";
import { insights } from "@/lib/content";

export function generateStaticParams() {
  return insights.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = insights.find((p) => p.slug === slug);
  if (!post) return {};
  return { title: post.title, description: post.excerpt };
}

export default async function InsightPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = insights.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = insights.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <>
      <section className="relative overflow-hidden bg-navy py-20 text-white md:py-28">
        <BlueprintGrid />
        <DiagonalAccent className="right-0 top-0 h-full w-1/3" />
        <Container className="relative">
          <Link
            href="/insights"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/70 hover:text-teal"
          >
            <IconArrowRight className="h-4 w-4 rotate-180" />
            All insights
          </Link>
          <Eyebrow tone="white">{post.category}</Eyebrow>
          <h1 className="mt-4 max-w-3xl text-balance font-heading text-3xl font-semibold leading-tight tracking-tight md:text-5xl">
            {post.title}
          </h1>
        </Container>
      </section>

      <section className="py-24 md:py-32">
        <Container>
          <div className="mx-auto max-w-3xl space-y-6">
            {post.body.map((paragraph, i) => (
              <p key={i} className="text-base leading-relaxed text-charcoal/80">
                {paragraph}
              </p>
            ))}
          </div>

          <div className="mx-auto mt-16 max-w-3xl rounded-xl bg-light-gray p-8 text-center">
            <h2 className="font-heading text-xl font-semibold text-navy">
              Facing something similar on your line?
            </h2>
            <p className="mt-2 text-sm text-charcoal/70">
              Talk to an IndMeth engineer about your specific process.
            </p>
            <div className="mt-6 flex justify-center">
              <Button href="/contact">Contact Us</Button>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mx-auto mt-20 max-w-3xl">
              <h2 className="font-heading text-lg font-semibold text-navy">More insights</h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {related.map((p) => (
                  <Link
                    key={p.slug}
                    href={`/insights/${p.slug}`}
                    className="group rounded-xl border border-navy/10 p-6 transition-all hover:border-teal/30 hover:shadow-lg hover:shadow-navy/5"
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                      {p.category}
                    </span>
                    <h3 className="mt-2 font-heading text-base font-semibold text-navy">
                      {p.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
