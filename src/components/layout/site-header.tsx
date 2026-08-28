import Link from "next/link";
import { Suspense } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { CivicLogo } from "@/components/home/civic-logo";
import { ModeToggle } from "@/components/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { isAdminRole } from "@/lib/auth/roles";
import { getSession } from "@/lib/session";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <CivicLogo className="mr-0 px-0" />
        <div className="flex items-center gap-2">
          <ModeToggle />
          <Suspense fallback={<HeaderAuthSkeleton />}>
            <SiteHeaderAuth />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function SiteHeaderAuth() {
  const session = await getSession().catch(() => null);

  if (session) {
    return (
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
    );
  }

  return (
    <>
      <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>
        Sign in
      </Link>
      <Link href="/sign-up" className={buttonVariants()}>
        Sign up
      </Link>
    </>
  );
}

function HeaderAuthSkeleton() {
  return <div className="h-8 w-36 animate-pulse rounded-md bg-muted" />;
}
