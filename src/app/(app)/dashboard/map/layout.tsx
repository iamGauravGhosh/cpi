import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function MapLayout({ children }: LayoutProps<"/dashboard/map">) {
  return <MapsProvider>{children}</MapsProvider>;
}
