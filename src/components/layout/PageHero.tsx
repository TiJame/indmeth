import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { BlueprintGrid, DiagonalAccent } from "@/components/ui/Blueprint";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-navy py-20 text-white md:py-28">
      <BlueprintGrid />
      <DiagonalAccent className="right-0 top-0 h-full w-1/3" />
      <Container className="relative">
        <Eyebrow tone="white">{eyebrow}</Eyebrow>
        <h1 className="mt-6 max-w-3xl text-balance font-heading text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/75 md:text-lg">
            {description}
          </p>
        )}
        {children}
      </Container>
    </section>
  );
}
