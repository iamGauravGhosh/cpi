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
import { reverseGeocodeAction } from "@/lib/civic/actions";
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
      return "Couldn't determine your location. Search an address or drop a pin on the map.";
    case error.TIMEOUT:
      return "Timed out reading your location. Try again or drop a pin on the map.";
    default:
      return "Could not read your location. Search an address or drop a pin on the map.";
  }
}

function isGeolocationError(error: unknown): error is GeolocationPositionError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "number"
  );
}

function requestPosition(options: PositionOptions) {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (result) => resolve(result.coords),
      reject,
      options,
    );
  });
}

function watchPositionOnce(options: PositionOptions, waitMs: number) {
  return new Promise<GeolocationCoordinates>((resolve, reject) => {
    let settled = false;
    const watchId = navigator.geolocation.watchPosition(
      (result) => {
        if (settled) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        navigator.geolocation.clearWatch(watchId);
        resolve(result.coords);
      },
      (error) => {
        if (settled || error.code !== error.PERMISSION_DENIED) {
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        navigator.geolocation.clearWatch(watchId);
        reject(error);
      },
      { ...options, timeout: Infinity },
    );
    const timer = window.setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      reject(
        Object.assign(new Error("Timed out reading your location."), {
          code: 3,
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        }),
      );
    }, waitMs);
  });
}

async function cityHintLocation(): Promise<MapLocation | null> {
  try {
    const response = await fetch("https://ipapi.co/json/", {
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      return null;
    }
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) {
      return null;
    }
    const lat = Number("latitude" in data ? data.latitude : NaN);
    const lng = Number("longitude" in data ? data.longitude : NaN);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    return { lat, lng };
  } catch {
    return null;
  }
}

function coordsToLocation(coords: GeolocationCoordinates): MapLocation {
  return { lat: coords.latitude, lng: coords.longitude };
}

async function readBrowserLocation(): Promise<MapLocation> {
  if (!navigator.geolocation) {
    throw new Error("Geolocation is not available in this browser.");
  }
  if (!window.isSecureContext) {
    throw new Error(
      "Location requires https or localhost. Open the app from the same origin shown in the address bar.",
    );
  }

  let permissionState: PermissionState | undefined;
  try {
    permissionState = (
      await navigator.permissions?.query({ name: "geolocation" })
    )?.state;
  } catch {
    // Safari and some Chromium builds reject this query.
  }
  if (permissionState === "denied") {
    throw new Error(
      "Location access is blocked. Allow it for this site in the browser settings.",
    );
  }

  const preferGps =
    navigator.maxTouchPoints > 1 || /Mobi|Android/i.test(navigator.userAgent);
  const attempts: PositionOptions[] = preferGps
    ? [
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 },
        { enableHighAccuracy: false, timeout: 12_000, maximumAge: 5 * 60_000 },
      ]
    : [
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
        { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
      ];

  let lastError: unknown;
  let locationServiceDown = false;
  for (const options of attempts) {
    const started = performance.now();
    try {
      return coordsToLocation(await requestPosition(options));
    } catch (error) {
      lastError = error;
      if (isGeolocationError(error) && error.code === error.PERMISSION_DENIED) {
        throw error;
      }
      if (
        isGeolocationError(error) &&
        error.code === error.POSITION_UNAVAILABLE &&
        performance.now() - started < 1500
      ) {
        locationServiceDown = true;
        break;
      }
    }
  }

  if (!locationServiceDown) {
    try {
      return coordsToLocation(
        await watchPositionOnce(
          { enableHighAccuracy: preferGps, maximumAge: 0 },
          preferGps ? 12_000 : 6_000,
        ),
      );
    } catch (error) {
      lastError = error;
      if (isGeolocationError(error) && error.code === error.PERMISSION_DENIED) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Could not read your location.");
}

function MapCamera({
  position,
  minZoom = 16,
}: {
  position: google.maps.LatLngLiteral;
  minZoom?: number;
}) {
  const map = useMap();
  const { lat, lng } = position;

  useEffect(() => {
    if (!map) {
      return;
    }
    map.panTo({ lat, lng });
    const zoom = map.getZoom() ?? 13;
    if (zoom < minZoom) {
      map.setZoom(minZoom);
    }
  }, [map, lat, lng, minZoom]);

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
  const onResolvedRef = useRef(onResolved);
  const areaRef = useRef(location.area);
  const { lat, lng } = location;

  useEffect(() => {
    onResolvedRef.current = onResolved;
    areaRef.current = location.area;
  }, [onResolved, location.area]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void reverseGeocodeAction({ lat, lng }).then((result) => {
        if (cancelled || !result?.address) {
          return;
        }
        onResolvedRef.current({
          lat,
          lng,
          address: result.address,
          area: result.area ?? areaRef.current,
        });
      });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lat, lng]);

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
  const [mapHint, setMapHint] = useState<MapLocation | null>(null);

  async function useBrowserLocation() {
    setLocating(true);
    try {
      const location = await readBrowserLocation();
      setMapHint(null);
      onChange(location);
    } catch (error) {
      if (isGeolocationError(error)) {
        toast.error(geolocationMessage(error));
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Could not read your location.");
      }
      if (!value) {
        const hint = await cityHintLocation();
        if (hint) {
          setMapHint(hint);
        }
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
          ) : mapHint ? (
            <MapCamera position={mapHint} minZoom={12} />
          ) : null}
        </Map>
      </div>
      <p className="inline-flex items-start gap-1.5 text-xs text-muted-foreground">
        <MapPin className="mt-0.5 size-3.5 shrink-0" />
        {value?.address ||
          (value
            ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : mapHint
              ? "Showing your city. Click the map to drop a pin."
              : "Click the map to drop a pin.")}
        {value?.area ? ` · ${value.area}` : ""}
      </p>
    </div>
  );
}
