import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { CivicLogo } from "@/components/home/civic-logo";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { isAdminRole } from "@/lib/auth/roles";
import { getSession } from "@/lib/session";

export async function SiteHeader() {
  const session = await getSession().catch(() => null);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <CivicLogo className="mr-0 px-0" />
        <div className="flex items-center gap-2">
          <ModeToggle />
          {session ? (
            <>
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Dashboard
              </Link>
              {isAdminRole(session.user.role) ? (
                <Link
                  href="/dashboard/users"
                  className={buttonVariants({ variant: "ghost" })}
                >
                  Users
                </Link>
              ) : null}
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
