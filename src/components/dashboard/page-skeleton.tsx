export function DashboardPageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-3">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="h-4 w-full max-w-xl animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export function DashboardNavSkeleton() {
  return <div className="h-11" aria-hidden="true" />;
}

export function SiteHeaderSkeleton() {
  return <div className="h-14 border-b" aria-hidden="true" />;
}

export function MapSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-8 w-full max-w-md animate-pulse rounded-full bg-muted" />
      <div className="h-[min(70vh,560px)] animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

export function FormSkeleton() {
  return <div className="h-[28rem] animate-pulse rounded-xl bg-muted" />;
}
