import { ColorScheme, RenderingType } from "@vis.gl/react-google-maps";

import { env } from "@/lib/env";

import { civicDarkStyles, civicLightStyles } from "./legacy";

export { civicDarkStyles, civicLightStyles } from "./legacy";

export const CIVIC_MAP_BACKGROUND = {
  light: "#f4efe6",
  dark: "#161c26",
} as const;

export const CIVIC_PIN_TEAL = "#0f766e";

const controls = {
  gestureHandling: "greedy" as const,
  streetViewControl: false as const,
  mapTypeControl: false as const,
  fullscreenControl: false as const,
  clickableIcons: false as const,
};

type CivicMapProps = {
  colorScheme?: ColorScheme;
  mapId?: string;
  styles?: google.maps.MapTypeStyle[];
  renderingType?: RenderingType;
  backgroundColor: string;
  gestureHandling: "greedy";
  streetViewControl: false;
  mapTypeControl: false;
  fullscreenControl: false;
  clickableIcons: false;
};

/**
 * Shared Google Map options.
 *
 * Cloud JSON (`civic-light.json` / `civic-dark.json`) is imported in
 * Google Cloud Console and attached to NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID.
 *
 * Without a Map ID the same palette is applied with the JS `styles` array on
 * a raster map. A Map ID cannot be combined with `styles`.
 */
export function getCivicMapProps(colorScheme: ColorScheme): CivicMapProps {
  const dark = colorScheme === ColorScheme.DARK;
  const mapId = env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;
  const backgroundColor = dark
    ? CIVIC_MAP_BACKGROUND.dark
    : CIVIC_MAP_BACKGROUND.light;

  if (mapId) {
    return {
      mapId,
      colorScheme,
      backgroundColor,
      ...controls,
    };
  }

  return {
    styles: dark ? civicDarkStyles : civicLightStyles,
    renderingType: RenderingType.RASTER,
    backgroundColor,
    ...controls,
  };
}

export function civicMapUsesCloudStyle() {
  return Boolean(env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID);
}
