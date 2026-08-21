import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { getSession } from "@/lib/session";

export async function SiteHeader() {
  const session = await getSession().catch(() => null);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="font-heading text-sm font-semibold tracking-tight">
          cpi
        </Link>
        <div className="flex items-center gap-2">
          <ModeToggle />
          {session ? (
            <>
              <Link href="/dashboard" className={buttonVariants({ variant: "ghost" })}>
                Dashboard
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>
                Sign in
              </Link>
              <Link href="/sign-up" className={buttonVariants()}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
