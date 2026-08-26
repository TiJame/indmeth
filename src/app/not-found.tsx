import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { BlueprintGrid, DiagonalAccent } from "@/components/ui/Blueprint";
import { Eyebrow } from "@/components/ui/Eyebrow";

export default function NotFound() {
  return (
    <section className="relative flex min-h-[70vh] items-center overflow-hidden bg-navy text-white">
      <BlueprintGrid />
      <DiagonalAccent className="right-0 top-0 h-full w-1/3" />
      <Container className="relative py-24 text-center">
        <Eyebrow tone="white">404</Eyebrow>
        <h1 className="mx-auto mt-6 max-w-xl text-balance font-heading text-3xl font-semibold tracking-tight md:text-5xl">
          This page went out of spec
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-white/70">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you
          back on track.
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Button href="/">Back to Home</Button>
          <Button href="/contact" variant="outlineLight">
            Contact Us
          </Button>
        </div>
      </Container>
    </section>
  );
}
