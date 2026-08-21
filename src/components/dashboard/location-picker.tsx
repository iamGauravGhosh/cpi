"use client";

import {
  AdvancedMarker,
  Map,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { LocateFixed, MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_MAP_CENTER } from "@/lib/civic/constants";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

export type MapLocation = {
  lat: number;
  lng: number;
  address?: string;
  area?: string;
};

function MapCamera({ position }: { position: google.maps.LatLngLiteral }) {
  const map = useMap();
  const { lat, lng } = position;

  useEffect(() => {
    if (!map) {
      return;
    }
    map.panTo({ lat, lng });
  }, [map, lat, lng]);

  return null;
}

function PlaceSearch({
  onSelect,
}: {
  onSelect: (location: MapLocation) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary("places");

  useEffect(() => {
    if (!places || !inputRef.current) {
      return;
    }

    const autocomplete = new places.Autocomplete(inputRef.current, {
      fields: ["geometry", "formatted_address", "name", "address_components"],
    });

    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      const lat = place.geometry?.location?.lat();
      const lng = place.geometry?.location?.lng();
      if (lat == null || lng == null) {
        return;
      }

      const area =
        place.address_components?.find((part) =>
          part.types.includes("sublocality_level_1"),
        )?.long_name ??
        place.address_components?.find((part) =>
          part.types.includes("locality"),
        )?.long_name;

      onSelect({
        lat,
        lng,
        address: place.formatted_address ?? place.name,
        area,
      });
    });

    return () => listener.remove();
  }, [places, onSelect]);

  return (
    <Input
      ref={inputRef}
      placeholder="Search an address or landmark"
      aria-label="Search location"
    />
  );
}

function ReverseGeocode({
  location,
  onResolved,
}: {
  location: MapLocation;
  onResolved: (location: MapLocation) => void;
}) {
  const geocoding = useMapsLibrary("geocoding");
  const onResolvedRef = useRef(onResolved);
  const areaRef = useRef(location.area);
  const { lat, lng } = location;

  useEffect(() => {
    onResolvedRef.current = onResolved;
    areaRef.current = location.area;
  }, [onResolved, location.area]);

  useEffect(() => {
    if (!geocoding) {
      return;
    }
    const geocoder = new geocoding.Geocoder();
    void geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status !== "OK" || !results?.[0]) {
        return;
      }
      const result = results[0];
      const resolvedArea =
        result.address_components.find((part) =>
          part.types.includes("sublocality_level_1"),
        )?.long_name ??
        result.address_components.find((part) =>
          part.types.includes("locality"),
        )?.long_name;
      onResolvedRef.current({
        lat,
        lng,
        address: result.formatted_address,
        area: resolvedArea ?? areaRef.current,
      });
    });
  }, [geocoding, lat, lng]);

  return null;
}

export function LocationPicker({
  value,
  onChange,
  className,
}: {
  value: MapLocation | null;
  onChange: (location: MapLocation) => void;
  className?: string;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const position = value ?? DEFAULT_MAP_CENTER;

  function useBrowserLocation() {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        onChange({
          lat: result.coords.latitude,
          lng: result.coords.longitude,
          address: value?.address,
          area: value?.area,
        });
      },
      () => toast.error("Could not read your location."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  if (!apiKey) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        <div className="rounded-xl border bg-muted/40 p-4 text-sm">
          <p className="font-medium">Google Maps key missing</p>
          <p className="mt-1 text-muted-foreground">
            Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to drop a pin on a map. You can
            still use device location or enter coordinates.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            type="number"
            step="0.0001"
            aria-label="Latitude"
            placeholder="Latitude"
            value={value?.lat ?? ""}
            onChange={(event) =>
              onChange({
                lat: Number(event.target.value),
                lng: value?.lng ?? DEFAULT_MAP_CENTER.lng,
                address: value?.address,
                area: value?.area,
              })
            }
          />
          <Input
            type="number"
            step="0.0001"
            aria-label="Longitude"
            placeholder="Longitude"
            value={value?.lng ?? ""}
            onChange={(event) =>
              onChange({
                lat: value?.lat ?? DEFAULT_MAP_CENTER.lat,
                lng: Number(event.target.value),
                address: value?.address,
                area: value?.area,
              })
            }
          />
        </div>
        <Input
          aria-label="Address or landmark"
          placeholder="Address or landmark"
          value={value?.address ?? ""}
          onChange={(event) =>
            onChange({
              lat: value?.lat ?? DEFAULT_MAP_CENTER.lat,
              lng: value?.lng ?? DEFAULT_MAP_CENTER.lng,
              address: event.target.value,
              area: value?.area,
            })
          }
        />
        <Input
          aria-label="Area or ward"
          placeholder="Area / ward"
          value={value?.area ?? ""}
          onChange={(event) =>
            onChange({
              lat: value?.lat ?? DEFAULT_MAP_CENTER.lat,
              lng: value?.lng ?? DEFAULT_MAP_CENTER.lng,
              address: value?.address,
              area: event.target.value,
            })
          }
        />
        <Button type="button" variant="outline" onClick={useBrowserLocation}>
          <LocateFixed className="size-4" />
          Use my location
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <PlaceSearch onSelect={onChange} />
        </div>
        <Button type="button" variant="outline" onClick={useBrowserLocation}>
          <LocateFixed className="size-4" />
          Use my location
        </Button>
      </div>
      <div className="h-[320px] overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Map
          defaultCenter={DEFAULT_MAP_CENTER}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          onClick={(event) => {
            const latLng = event.detail.latLng;
            if (!latLng) {
              return;
            }
            onChange({
              lat: latLng.lat,
              lng: latLng.lng,
              address: value?.address,
              area: value?.area,
            });
          }}
        >
          <MapCamera position={position} />
          {value ? (
            <>
              <ReverseGeocode location={value} onResolved={onChange} />
              <AdvancedMarker position={value}>
                <Pin background="#0f766e" borderColor="#fff" glyphColor="#fff" />
              </AdvancedMarker>
            </>
          ) : null}
        </Map>
      </div>
      <p className="inline-flex items-start gap-1.5 text-xs text-muted-foreground">
        <MapPin className="mt-0.5 size-3.5 shrink-0" />
        {value?.address ||
          (value
            ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : "Click the map to drop a pin.")}
        {value?.area ? ` · ${value.area}` : ""}
      </p>
    </div>
  );
}
