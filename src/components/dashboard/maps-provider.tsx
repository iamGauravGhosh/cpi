"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { env } from "@/lib/env";

export function MapsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const { resolvedTheme } = useTheme();

  if (!apiKey) {
    return children;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={["places", "geocoding", "marker"]}
      language="en"
      region="IN"
      onError={() => {
        toast.error(
          "Google Maps failed to load. Check the API key, billing, and HTTP referrer restrictions.",
        );
      }}
    >
      <div data-map-theme={resolvedTheme}>{children}</div>
    </APIProvider>
  );
}
