"use client";

import Link from "next/link";

import { NavbarButton } from "@/components/ui/resizable-navbar";
import { useSession } from "@/lib/auth-client";

export function CivicNavbarAuth({ mobile = false }: { mobile?: boolean }) {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session);

  if (isAuthenticated) {
    return (
      <NavbarButton as={Link} href="/dashboard" variant="dark" className={mobile ? "w-full" : undefined}>
        Dashboard
      </NavbarButton>
    );
  }

  if (mobile) {
    return (
      <>
        <NavbarButton as={Link} href="/sign-in" variant="primary" className="w-full">
          Sign in
        </NavbarButton>
        <NavbarButton as={Link} href="/sign-up" variant="dark" className="w-full">
          Get started
        </NavbarButton>
      </>
    );
  }

  return (
    <>
      <NavbarButton as={Link} href="/sign-in" variant="secondary">
        Sign in
      </NavbarButton>
      <NavbarButton as={Link} href="/sign-up" variant="dark">
        Get started
      </NavbarButton>
    </>
  );
}
