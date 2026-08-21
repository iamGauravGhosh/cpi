import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function ComplaintDetailLayout({
  children,
}: LayoutProps<"/dashboard/complaints/[id]">) {
  return <MapsProvider>{children}</MapsProvider>;
}
