import { CivicNavbarAuth } from "@/components/home/civic-navbar-auth";
import { CivicNavbarFrame } from "@/components/home/civic-navbar-frame";

export function CivicNavbar() {
  return (
    <CivicNavbarFrame
      authDesktop={<CivicNavbarAuth />}
      authMobile={<CivicNavbarAuth mobile />}
    />
  );
}
