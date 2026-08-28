"use client";

import {
  AdvancedMarker,
  ColorScheme,
  Map,
  Pin,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { LocateFixed, MapPin } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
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

function geolocationMessage(error: GeolocationPositionError) {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Location access is blocked. Allow it for this site in the browser settings.";
    case error.POSITION_UNAVAILABLE:
      return "Location is unavailable. Turn on system location services and try again.";
    case error.TIMEOUT:
      return "Timed out reading your location. Try again or drop a pin on the map.";
    default:
      return "Could not read your location.";
  }
}

function readBrowserLocation() {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not available in this browser."));
      return;
    }
    if (!window.isSecureContext) {
      reject(
        new Error("Location requires https or localhost. Open the app from the same origin shown in the address bar."),
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) => resolve(result.coords),
      (error) => {
        if (error.code !== error.TIMEOUT) {
          reject(error);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (result) => resolve(result.coords),
          reject,
          { enableHighAccuracy: false, timeout: 20000, maximumAge: 60_000 },
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60_000 },
    );
  });
}

function MapCamera({ position }: { position: google.maps.LatLngLiteral }) {
  const map = useMap();
  const { lat, lng } = position;

  useEffect(() => {
    if (!map) {
      return;
    }
    map.panTo({ lat, lng });
    const zoom = map.getZoom() ?? 13;
    if (zoom < 16) {
      map.setZoom(16);
    }
  }, [map, lat, lng]);

  return null;
}

function PlaceSearch({
  onSelect,
}: {
  onSelect: (location: MapLocation) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const places = useMapsLibrary("places");
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const host = hostRef.current;
    if (!places?.PlaceAutocompleteElement || !host) {
      return;
    }

    const element: google.maps.places.PlaceAutocompleteElement =
      new places.PlaceAutocompleteElement({
        includedRegionCodes: ["in"],
        placeholder: "Search an address or landmark",
        requestedRegion: "IN",
      });
    element.style.width = "100%";
    host.replaceChildren(element);

    const onPlaceSelect = (
      event: google.maps.places.PlacePredictionSelectEvent,
    ) => {
      void (async () => {
        const place = event.placePrediction.toPlace();
        await place.fetchFields({
          fields: [
            "displayName",
            "formattedAddress",
            "location",
            "addressComponents",
          ],
        });
        const location = place.location;
        if (!location) {
          return;
        }

        const area =
          place.addressComponents?.find((part) =>
            part.types.includes("sublocality_level_1"),
          )?.longText ??
          place.addressComponents?.find((part) =>
            part.types.includes("locality"),
          )?.longText;

        onSelectRef.current({
          lat: location.lat(),
          lng: location.lng(),
          address: place.formattedAddress ?? place.displayName ?? undefined,
          area: area ?? undefined,
        });
      })();
    };

    element.addEventListener("gmp-select", onPlaceSelect as EventListener);
    return () => {
      element.removeEventListener("gmp-select", onPlaceSelect as EventListener);
      element.remove();
    };
  }, [places]);

  return (
    <div
      ref={hostRef}
      className="min-h-9 w-full min-w-0 flex-1"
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
  const { resolvedTheme } = useTheme();
  const [locating, setLocating] = useState(false);

  async function useBrowserLocation() {
    setLocating(true);
    try {
      const coords = await readBrowserLocation();
      onChange({
        lat: coords.latitude,
        lng: coords.longitude,
      });
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        typeof error.code === "number"
      ) {
        toast.error(geolocationMessage(error as GeolocationPositionError));
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Could not read your location.");
      }
    } finally {
      setLocating(false);
    }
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
        <Button
          type="button"
          variant="outline"
          onClick={() => void useBrowserLocation()}
          disabled={locating}
        >
          <LocateFixed className="size-4" />
          {locating ? "Finding…" : "Use my location"}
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
        <Button
          type="button"
          variant="outline"
          onClick={() => void useBrowserLocation()}
          disabled={locating}
        >
          <LocateFixed className="size-4" />
          {locating ? "Finding…" : "Use my location"}
        </Button>
      </div>
      <div className="h-[320px] overflow-hidden rounded-xl ring-1 ring-foreground/10">
        <Map
          defaultCenter={DEFAULT_MAP_CENTER}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          colorScheme={
            resolvedTheme === "dark" ? ColorScheme.DARK : ColorScheme.LIGHT
          }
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
          {value ? (
            <>
              <MapCamera position={value} />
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
