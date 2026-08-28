"use client";

import { AdvancedMarker, Map, Pin } from "@vis.gl/react-google-maps";
import { MapPin } from "lucide-react";

import { useMapColorScheme } from "@/components/dashboard/maps-provider";
import { env } from "@/lib/env";

export function IssueLocationMap({
  lat,
  lng,
  title,
  address,
}: {
  lat: number;
  lng: number;
  title: string;
  address?: string | null;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const colorScheme = useMapColorScheme();

  if (!apiKey) {
    return (
      <p className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 size-4 shrink-0" />
        {address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`}
      </p>
    );
  }

  return (
    <div className="h-56 overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10">
      <Map
        defaultCenter={{ lat, lng }}
        defaultZoom={16}
        mapId="DEMO_MAP_ID"
        colorScheme={colorScheme}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
      >
        <AdvancedMarker position={{ lat, lng }} title={title}>
          <Pin background="#0f766e" borderColor="#fff" glyphColor="#fff" />
        </AdvancedMarker>
      </Map>
    </div>
  );
}
