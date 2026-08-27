"use client";

import { useState, type ReactNode } from "react";

import { CivicLogo } from "@/components/home/civic-logo";
import { homeNavItems } from "@/components/home/nav-items";
import { ModeToggle } from "@/components/mode-toggle";
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  Navbar,
  NavBody,
  NavItems,
} from "@/components/ui/resizable-navbar";

export function CivicNavbarFrame({
  authDesktop,
  authMobile,
}: {
  authDesktop: ReactNode;
  authMobile: ReactNode;
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <Navbar className="fixed top-0">
      <NavBody>
        <CivicLogo className="mr-0" />
        <NavItems items={homeNavItems} />
        <div className="relative z-20 flex items-center gap-2">
          <ModeToggle />
          {authDesktop}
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
          <div
            className="flex w-full flex-col gap-2"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {authMobile}
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}
