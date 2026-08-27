"use client";

import { APIProvider } from "@vis.gl/react-google-maps";
import { useTheme } from "next-themes";

import { env } from "@/lib/env";

export function MapsProvider({
  children,
  libraries,
}: {
  children: React.ReactNode;
  libraries?: string[];
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const { resolvedTheme } = useTheme();

  if (!apiKey) {
    return children;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={libraries}
      language="en"
      region="IN"
    >
      <div data-map-theme={resolvedTheme}>{children}</div>
    </APIProvider>
  );
}
