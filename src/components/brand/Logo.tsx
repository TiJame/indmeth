import { Mark } from "./Mark";

type LogoVariant = "light" | "dark" | "teal";

interface LogoProps {
  variant?: LogoVariant;
  withTagline?: boolean;
  className?: string;
}

const TEXT_COLOR: Record<LogoVariant, { ind: string; meth: string; tagline: string }> = {
  light: { ind: "text-navy", meth: "text-teal", tagline: "text-navy/70" },
  dark: { ind: "text-white", meth: "text-teal", tagline: "text-white/70" },
  teal: { ind: "text-white", meth: "text-navy", tagline: "text-white/80" },
};

export function Logo({ variant = "light", withTagline = false, className = "" }: LogoProps) {
  const t = TEXT_COLOR[variant];
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <Mark variant={variant} className="h-8 w-auto shrink-0 md:h-9" />
      <div className="flex flex-col leading-none">
        <span className="font-heading text-xl font-semibold tracking-tight md:text-2xl">
          <span className={t.ind}>Ind</span>
          <span className={t.meth}>Meth</span>
        </span>
        {withTagline && (
          <span className={`mt-1 text-[10px] font-medium uppercase tracking-[0.18em] ${t.tagline}`}>
            Engineering better methods.
            <br />
            Delivering real results.
          </span>
        )}
      </div>
    </div>
  );
}
