"use client";

import { Map, type MapProps } from "@vis.gl/react-google-maps";

import { useCivicMapProps } from "@/components/dashboard/maps-provider";

export function CivicMap({ children, ...props }: MapProps) {
  const mapProps = useCivicMapProps();

  return (
    <Map {...mapProps} {...props}>
      {children}
    </Map>
  );
}
