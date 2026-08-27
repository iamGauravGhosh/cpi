import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function ReportLayout({
  children,
}: LayoutProps<"/dashboard/report">) {
  return (
    <>
      <link rel="preconnect" href="https://maps.googleapis.com" />
      <link rel="preconnect" href="https://maps.gstatic.com" />
      <MapsProvider libraries={["places"]}>{children}</MapsProvider>
    </>
  );
}
