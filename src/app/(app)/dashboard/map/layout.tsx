import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function MapLayout({ children }: LayoutProps<"/dashboard/map">) {
  return (
    <>
      <link rel="preconnect" href="https://maps.googleapis.com" />
      <link rel="preconnect" href="https://maps.gstatic.com" />
      <MapsProvider>{children}</MapsProvider>
    </>
  );
}
