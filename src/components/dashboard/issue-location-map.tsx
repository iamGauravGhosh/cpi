"use client";

import { MapPin } from "lucide-react";

import { CivicMap } from "@/components/dashboard/civic-map";
import { CivicMapPin } from "@/components/dashboard/civic-map-pin";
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

  if (!apiKey) {
    return (
      <p className="inline-flex items-start gap-1.5 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 size-4 shrink-0" />
        {address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`}
      </p>
    );
  }

  return (
    <div className="civic-google-map h-56 overflow-hidden rounded-xl ring-1 ring-foreground/10">
      <CivicMap defaultCenter={{ lat, lng }} defaultZoom={16}>
        <CivicMapPin position={{ lat, lng }} title={title} />
      </CivicMap>
    </div>
  );
}
