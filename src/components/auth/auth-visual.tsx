export function AuthVisual() {
  return (
    <div className="relative hidden overflow-hidden bg-primary/10 md:block">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(to right, oklch(0.55 0.04 195 / 0.16) 1px, transparent 1px), linear-gradient(to bottom, oklch(0.55 0.04 195 / 0.16) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,oklch(0.72_0.08_195_/_0.28),transparent_68%)]" />
      <div className="relative flex h-full min-h-full flex-col justify-end gap-3 p-8">
        <p className="font-heading text-2xl font-medium tracking-tight text-balance">
          From reporting to resolution.
        </p>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          File civic issues, track them across government portals, and see what
          your community is reporting.
        </p>
      </div>
    </div>
  );
}
