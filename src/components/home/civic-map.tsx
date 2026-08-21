const pins = [
  { id: "p1", cx: 118, cy: 168, color: "#ef4444", label: "Pothole" },
  { id: "p2", cx: 214, cy: 248, color: "#ef4444", label: "Pothole" },
  { id: "g1", cx: 312, cy: 132, color: "#eab308", label: "Garbage" },
  { id: "g2", cx: 428, cy: 214, color: "#eab308", label: "Garbage" },
  { id: "s1", cx: 176, cy: 92, color: "#3b82f6", label: "Streetlight" },
  { id: "s2", cx: 498, cy: 118, color: "#3b82f6", label: "Streetlight" },
  { id: "d1", cx: 360, cy: 292, color: "#f97316", label: "Drainage" },
  { id: "d2", cx: 252, cy: 336, color: "#f97316", label: "Drainage" },
];

const areas = [
  { name: "Area A", issues: 12, x: "8%", y: "58%" },
  { name: "Area B", issues: 4, x: "38%", y: "18%" },
  { name: "Area C", issues: 19, x: "68%", y: "62%" },
];

export function CivicIssueMap() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-[oklch(0.93_0.02_145)] ring-1 ring-foreground/10 dark:bg-[oklch(0.24_0.03_160)]">
      <svg
        viewBox="0 0 600 420"
        className="h-auto w-full"
        role="img"
        aria-label="Civic issue map of a neighbourhood with unresolved reports"
      >
        <rect width="600" height="420" fill="currentColor" className="text-transparent" />
        <rect x="36" y="28" width="168" height="118" rx="10" className="fill-emerald-700/25 dark:fill-emerald-400/20" />
        <rect x="392" y="248" width="148" height="108" rx="10" className="fill-emerald-700/25 dark:fill-emerald-400/20" />
        <rect x="430" y="40" width="120" height="72" rx="36" className="fill-sky-500/25 dark:fill-sky-400/20" />

        <g className="stroke-foreground/25 dark:stroke-white/20" strokeWidth="10" fill="none" strokeLinecap="round">
          <path d="M0 210 H600" />
          <path d="M0 120 H600" />
          <path d="M0 310 H600" />
          <path d="M150 0 V420" />
          <path d="M300 0 V420" />
          <path d="M450 0 V420" />
        </g>
        <g className="stroke-background/80" strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M0 210 H600" />
          <path d="M0 120 H600" />
          <path d="M0 310 H600" />
          <path d="M150 0 V420" />
          <path d="M300 0 V420" />
          <path d="M450 0 V420" />
        </g>

        <g className="fill-foreground/10 dark:fill-white/8">
          <rect x="48" y="148" width="72" height="44" rx="4" />
          <rect x="168" y="148" width="88" height="44" rx="4" />
          <rect x="324" y="148" width="96" height="44" rx="4" />
          <rect x="48" y="236" width="80" height="52" rx="4" />
          <rect x="324" y="236" width="64" height="52" rx="4" />
          <rect x="168" y="40" width="100" height="56" rx="4" />
          <rect x="324" y="40" width="72" height="56" rx="4" />
        </g>

        {pins.map((pin, index) => (
          <g key={pin.id}>
            <circle
              cx={pin.cx}
              cy={pin.cy}
              r="14"
              fill={pin.color}
              opacity="0.22"
              className="civic-pin-pulse"
              style={{ animationDelay: `${index * 0.28}s` }}
            />
            <circle cx={pin.cx} cy={pin.cy} r="6" fill={pin.color} />
            <circle cx={pin.cx} cy={pin.cy} r="2.5" fill="white" />
          </g>
        ))}
      </svg>

      {areas.map((area) => (
        <div
          key={area.name}
          className="absolute rounded-xl bg-background/90 px-3 py-2 text-xs shadow-lg ring-1 ring-foreground/10 backdrop-blur"
          style={{ left: area.x, top: area.y }}
        >
          <p className="font-medium">{area.name}</p>
          <p className="text-muted-foreground">{area.issues} unresolved issues</p>
        </div>
      ))}

      <div className="absolute top-3 left-3 flex flex-wrap gap-2 rounded-xl bg-background/90 px-3 py-2 text-[11px] shadow-lg ring-1 ring-foreground/10 backdrop-blur">
        <LegendDot color="bg-red-500" label="Pothole" />
        <LegendDot color="bg-yellow-500" label="Garbage" />
        <LegendDot color="bg-blue-500" label="Streetlight" />
        <LegendDot color="bg-orange-500" label="Drainage" />
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-2 rounded-full ${color}`} />
      {label}
    </span>
  );
}
