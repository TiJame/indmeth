type MarkVariant = "light" | "dark" | "teal";

const PALETTE: Record<MarkVariant, { m: string; iTop: string; iBottom: string; chamfer: string }> = {
  light: { m: "#0D1B2A", iTop: "#08969C", iBottom: "#0D1B2A", chamfer: "#08969C" },
  dark: { m: "#F2F4F7", iTop: "#08969C", iBottom: "#F2F4F7", chamfer: "#08969C" },
  teal: { m: "#FFFFFF", iTop: "#FFFFFF", iBottom: "#0D1B2A", chamfer: "#0D1B2A" },
};

interface MarkProps {
  variant?: MarkVariant;
  className?: string;
}

export function Mark({ variant = "light", className }: MarkProps) {
  const c = PALETTE[variant];
  return (
    <svg
      viewBox="0 0 460 360"
      className={className}
      role="img"
      aria-label="IndMeth"
      xmlns="http://www.w3.org/2000/svg"
    >
      <polygon points="60,20 115,20 95,150 40,150" fill={c.iTop} />
      <polygon points="85,165 140,165 110,340 55,340" fill={c.iBottom} />
      <polygon points="180,300 180,55 225,20 320,340 225,340" fill={c.m} />
      <polygon points="180,340 180,300 225,340" fill={c.chamfer} />
      <polygon points="320,340 415,20 460,55 460,340" fill={c.m} />
    </svg>
  );
}
