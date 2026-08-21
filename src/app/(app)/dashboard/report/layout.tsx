import { MapsProvider } from "@/components/dashboard/maps-provider";

export default function ReportLayout({
  children,
}: LayoutProps<"/dashboard/report">) {
  return <MapsProvider>{children}</MapsProvider>;
}
