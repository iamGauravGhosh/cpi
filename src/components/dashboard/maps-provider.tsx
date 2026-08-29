"use client";

import { APIProvider, ColorScheme } from "@vis.gl/react-google-maps";
import { useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";

import { civicMapUsesCloudStyle, getCivicMapProps } from "@/lib/civic/map-styles";
import { env } from "@/lib/env";

function subscribeHtmlTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function htmlTheme() {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function useMapColorScheme() {
  const theme = useSyncExternalStore(subscribeHtmlTheme, htmlTheme, () => "light");
  return theme === "dark" ? ColorScheme.DARK : ColorScheme.LIGHT;
}

export function useCivicMapProps() {
  const colorScheme = useMapColorScheme();
  return useMemo(() => getCivicMapProps(colorScheme), [colorScheme]);
}

export function MapsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const colorScheme = useMapColorScheme();

  if (!apiKey) {
    return children;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={["places", "marker"]}
      language="en"
      region="IN"
      onError={() => {
        toast.error(
          "Google Maps failed to load. Check the API key, billing, and HTTP referrer restrictions.",
        );
      }}
    >
      <div
        data-map-theme={colorScheme === ColorScheme.DARK ? "dark" : "light"}
        data-map-style={civicMapUsesCloudStyle() ? "cloud" : "json"}
      >
        {children}
      </div>
    </APIProvider>
  );
}
