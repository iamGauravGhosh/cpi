import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function ComplaintDetailLayout({
  children,
}: LayoutProps<"/dashboard/complaints/[id]">) {
  return (
    <>
      <link rel="preconnect" href="https://maps.googleapis.com" />
      <link rel="preconnect" href="https://maps.gstatic.com" />
      <MapsProvider>{children}</MapsProvider>
    </>
  );
}
