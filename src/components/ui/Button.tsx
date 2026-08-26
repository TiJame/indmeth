import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "outline" | "outlineLight" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-teal text-white hover:bg-teal-dark",
  outline: "border border-navy text-navy hover:bg-navy hover:text-white",
  outlineLight: "border border-white/40 text-white hover:bg-white hover:text-navy",
  ghost: "text-navy hover:text-teal",
};

interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
  external?: boolean;
}

export function Button({ href, children, variant = "primary", className = "", external }: ButtonProps) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-md px-6 py-3.5 text-sm font-semibold uppercase tracking-wide transition-colors ${variants[variant]} ${className}`;

  if (external || href.startsWith("http") || href.startsWith("tel:") || href.startsWith("mailto:")) {
    return (
      <a
        href={href}
        className={classes}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
