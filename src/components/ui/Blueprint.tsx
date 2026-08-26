export function BlueprintGrid({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="blueprint-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(242,244,247,0.06)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#blueprint-grid)" />
    </svg>
  );
}

export function FactorySkyline({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full md:h-56 ${className}`}
      aria-hidden="true"
    >
      <polygon
        points="0,220 0,140 60,140 60,90 120,90 120,150 180,150 180,80 200,80 200,150 260,150 260,110 340,110 340,150 400,150 400,60 420,60 420,150 480,150 480,100 560,100 560,150 640,150 640,90 660,90 660,150 740,150 740,120 820,120 820,150 900,150 900,70 920,70 920,150 1000,150 1000,95 1080,95 1080,150 1160,150 1160,85 1180,85 1180,150 1260,150 1260,115 1340,115 1340,150 1400,150 1400,90 1440,90 1440,220"
        fill="#0A1520"
      />
    </svg>
  );
}

export function DiagonalAccent({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 400"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute ${className}`}
      aria-hidden="true"
    >
      <polygon points="200,0 200,400 100,400" fill="#08969C" fillOpacity="0.08" />
      <polygon points="200,0 200,200 150,400 100,400" fill="#08969C" fillOpacity="0.06" />
    </svg>
  );
}
