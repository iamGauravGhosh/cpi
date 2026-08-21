"use client";

import Link from "next/link";
import { useState } from "react";

import { CivicLogo } from "@/components/home/civic-logo";
import { homeNavItems } from "@/components/home/nav-items";
import { ModeToggle } from "@/components/mode-toggle";
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  Navbar,
  NavbarButton,
  NavBody,
  NavItems,
} from "@/components/ui/resizable-navbar";
import { useSession } from "@/lib/auth-client";

export function CivicNavbar() {
  const { data: session } = useSession();
  const isAuthenticated = Boolean(session);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <Navbar className="fixed top-0">
      <NavBody>
        <CivicLogo className="mr-0" />
        <NavItems items={homeNavItems} />
        <div className="relative z-20 flex items-center gap-2">
          <ModeToggle />
          {isAuthenticated ? (
            <NavbarButton as={Link} href="/dashboard" variant="dark">
              Dashboard
            </NavbarButton>
          ) : (
            <>
              <NavbarButton as={Link} href="/sign-in" variant="secondary">
                Sign in
              </NavbarButton>
              <NavbarButton as={Link} href="/sign-up" variant="dark">
                Get started
              </NavbarButton>
            </>
          )}
        </div>
      </NavBody>

      <MobileNav>
        <MobileNavHeader>
          <CivicLogo className="mr-0" />
          <div className="flex items-center gap-2 pr-2">
            <ModeToggle />
            <MobileNavToggle
              isOpen={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen((open) => !open)}
            />
          </div>
        </MobileNavHeader>

        <MobileNavMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
        >
          {homeNavItems.map((item) => (
            <a
              key={item.link}
              href={item.link}
              onClick={() => setIsMobileMenuOpen(false)}
              className="relative text-neutral-600 dark:text-neutral-300"
            >
              <span className="block">{item.name}</span>
            </a>
          ))}
          <div className="flex w-full flex-col gap-2">
            {isAuthenticated ? (
              <NavbarButton
                as={Link}
                href="/dashboard"
                variant="dark"
                className="w-full"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Dashboard
              </NavbarButton>
            ) : (
              <>
                <NavbarButton
                  as={Link}
                  href="/sign-in"
                  variant="primary"
                  className="w-full"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Sign in
                </NavbarButton>
                <NavbarButton
                  as={Link}
                  href="/sign-up"
                  variant="dark"
                  className="w-full"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Get started
                </NavbarButton>
              </>
            )}
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
