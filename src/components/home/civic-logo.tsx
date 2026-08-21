import Link from "next/link";

import { cn } from "@/lib/utils";

export function CivicLogo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "relative z-20 mr-4 flex items-center gap-2 px-2 py-1 text-sm",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="size-4"
        >
          <path
            d="M12 21s7-6.2 7-11.2A7 7 0 0 0 5 9.8C5 14.8 12 21 12 21Z"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 10.2 11 12l3.8-3.8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="font-heading text-base font-semibold tracking-tight text-foreground">
        CivicResolve
      </span>
    </Link>
  );
}
