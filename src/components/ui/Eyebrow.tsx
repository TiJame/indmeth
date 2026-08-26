export function Eyebrow({
  children,
  tone = "teal",
}: {
  children: string;
  tone?: "teal" | "white";
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] ${
        tone === "teal" ? "text-teal" : "text-white/80"
      }`}
    >
      <span className={`h-px w-8 ${tone === "teal" ? "bg-teal" : "bg-white/60"}`} />
      {children}
    </span>
  );
}
