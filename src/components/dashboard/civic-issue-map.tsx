"use client";

import { InfoWindow, useMap } from "@vis.gl/react-google-maps";
import { LocateFixed } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CivicMap } from "@/components/dashboard/civic-map";
import { CivicMapPin, CivicOriginMarker } from "@/components/dashboard/civic-map-pin";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { SupportButton } from "@/components/dashboard/support-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  cityHintLocation,
  isGeolocationError,
  readBrowserLocation,
} from "@/lib/civic/browser-location";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  DEFAULT_MAP_CENTER,
  ISSUE_CATEGORIES,
  type IssueCategory,
  type IssueStatus,
} from "@/lib/civic/constants";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";

export type MapIssue = {
  id: string;
  title: string;
  category: IssueCategory;
  status: IssueStatus;
  latitude: number;
  longitude: number;
  address: string | null;
  area: string | null;
  affected: number;
  isReporter: boolean;
  supported: boolean;
};

type UserOrigin = {
  lat: number;
  lng: number;
  precise: boolean;
};

const NEARBY_KM = 6;
const NEIGHBOURHOOD_ZOOM = 14;
const CITY_ZOOM = 12;

function haversineKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km: number) {
  if (km < 1) {
    return `${Math.max(1, Math.round(km * 1000))} m away`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km away`;
  }
  return `${Math.round(km)} km away`;
}

function FitNearby({
  origin,
  issues,
  locating,
}: {
  origin: UserOrigin | null;
  issues: MapIssue[];
  locating: boolean;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !window.google?.maps) {
      return;
    }

    if (!origin && locating) {
      return;
    }

    if (origin) {
      const nearby = origin.precise
        ? issues.filter(
            (issue) =>
              haversineKm(origin, {
                lat: issue.latitude,
                lng: issue.longitude,
              }) <= NEARBY_KM,
          )
        : [];

      if (nearby.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        bounds.extend({ lat: origin.lat, lng: origin.lng });
        for (const issue of nearby) {
          bounds.extend({ lat: issue.latitude, lng: issue.longitude });
        }
        map.fitBounds(bounds, 80);
        const listener = google.maps.event.addListenerOnce(map, "idle", () => {
          const zoom = map.getZoom() ?? NEIGHBOURHOOD_ZOOM;
          if (zoom > 16) {
            map.setZoom(16);
          } else if (zoom < 13) {
            map.setZoom(13);
          }
        });
        return () => google.maps.event.removeListener(listener);
      }

      map.panTo({ lat: origin.lat, lng: origin.lng });
      map.setZoom(origin.precise ? NEIGHBOURHOOD_ZOOM : CITY_ZOOM);
      return;
    }

    if (issues.length === 0) {
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    for (const issue of issues) {
      bounds.extend({ lat: issue.latitude, lng: issue.longitude });
    }
    map.fitBounds(bounds, 64);
  }, [map, origin, issues, locating]);

  return null;
}

export function CivicIssueMap({
  issues,
  className,
}: {
  issues: MapIssue[];
  className?: string;
}) {
  const apiKey = env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const [category, setCategory] = useState<IssueCategory | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState<UserOrigin | null>(null);
  const [locating, setLocating] = useState(true);

  useEffect(() => {
    let cancelled = false;

    void cityHintLocation().then((hint) => {
      if (cancelled || !hint) {
        return;
      }
      setOrigin((current) =>
        current?.precise ? current : { ...hint, precise: false },
      );
    });

    void readBrowserLocation()
      .then((location) => {
        if (!cancelled) {
          setOrigin({ lat: location.lat, lng: location.lng, precise: true });
        }
      })
      .catch(() => {
        // Keep the city hint when GPS is blocked or unavailable.
      })
      .finally(() => {
        if (!cancelled) {
          setLocating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    const filtered =
      category === "all"
        ? issues
        : issues.filter((issue) => issue.category === category);
    if (!origin) {
      return filtered;
    }
    return [...filtered].sort(
      (left, right) =>
        haversineKm(origin, { lat: left.latitude, lng: left.longitude }) -
        haversineKm(origin, { lat: right.latitude, lng: right.longitude }),
    );
  }, [issues, category, origin]);
  const selected = visible.find((issue) => issue.id === selectedId) ?? null;

  async function locateNearby() {
    setLocating(true);
    try {
      const location = await readBrowserLocation();
      setOrigin({ lat: location.lat, lng: location.lng, precise: true });
    } catch (error) {
      const permissionDenied =
        isGeolocationError(error) && error.code === error.PERMISSION_DENIED;
      if (origin?.precise) {
        toast.error(
          permissionDenied
            ? "Location access is blocked. Allow it for this site in the browser settings."
            : "Couldn't refresh GPS. The map is still on your last location.",
        );
        return;
      }

      const hint = await cityHintLocation();
      if (hint) {
        setOrigin({ ...hint, precise: false });
        if (permissionDenied) {
          toast.error(
            "Location access is blocked. Allow it for this site in the browser settings.",
          );
        } else {
          toast.info(
            "Precise GPS is unavailable. Showing your city — pan to your neighbourhood.",
          );
        }
        return;
      }

      if (isGeolocationError(error)) {
        toast.error(
          permissionDenied
            ? "Location access is blocked. Allow it for this site in the browser settings."
            : "Couldn't determine your location. Pan the map to your area.",
        );
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Couldn't determine your location.");
      }
    } finally {
      setLocating(false);
    }
  }

  if (!apiKey) {
    return (
      <div className={cn("flex flex-col gap-3", className)}>
        <p className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to load the live civic map. Issue
          pins are listed below until then.
        </p>
        <IssueList issues={visible} origin={origin} />
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <FilterChip
          active={category === "all"}
          onClick={() => setCategory("all")}
          label="All"
        />
        {ISSUE_CATEGORIES.map((item) => (
          <FilterChip
            key={item}
            active={category === item}
            onClick={() => setCategory(item)}
            label={CATEGORY_LABELS[item]}
            color={CATEGORY_COLORS[item]}
          />
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => void locateNearby()}
          disabled={locating}
        >
          <LocateFixed className="size-3.5" />
          {locating ? "Finding…" : "Near me"}
        </Button>
      </div>
      {origin ? (
        <p className="text-xs text-muted-foreground">
          {origin.precise
            ? "Centered on your neighbourhood. Nearby reports are listed first."
            : "Showing your city. Allow location to zoom into your neighbourhood."}
        </p>
      ) : null}
      <div className="civic-google-map h-[min(70vh,560px)] overflow-hidden rounded-xl ring-1 ring-foreground/10">
        {origin || !locating ? (
        <CivicMap
          defaultCenter={origin ?? DEFAULT_MAP_CENTER}
          defaultZoom={origin?.precise ? NEIGHBOURHOOD_ZOOM : CITY_ZOOM}
        >
          <FitNearby origin={origin} issues={visible} locating={locating} />
          {origin ? (
            <CivicOriginMarker
              position={{ lat: origin.lat, lng: origin.lng }}
            />
          ) : null}
          {visible.map((issue) => (
            <CivicMapPin
              key={issue.id}
              position={{ lat: issue.latitude, lng: issue.longitude }}
              title={issue.title}
              color={CATEGORY_COLORS[issue.category]}
              onClick={() => setSelectedId(issue.id)}
            />
          ))}
          {selected ? (
            <InfoWindow
              position={{ lat: selected.latitude, lng: selected.longitude }}
              onCloseClick={() => setSelectedId(null)}
              maxWidth={280}
            >
              <div className="grid gap-2 p-1 text-sm text-popover-foreground">
                <p className="font-medium">{selected.title}</p>
                <p className="text-xs text-muted-foreground">
                  {CATEGORY_LABELS[selected.category]}
                  {selected.area ? ` · ${selected.area}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selected.affected} residents affected
                  {origin
                    ? ` · ${formatDistance(
                        haversineKm(origin, {
                          lat: selected.latitude,
                          lng: selected.longitude,
                        }),
                      )}`
                    : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/complaints/${selected.id}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    View
                  </Link>
                  {!selected.isReporter ? (
                    <SupportButton
                      issueId={selected.id}
                      alreadySupported={selected.supported}
                    />
                  ) : null}
                </div>
              </div>
            </InfoWindow>
          ) : null}
        </CivicMap>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Finding your area…
          </div>
        )}
      </div>
      <IssueList issues={visible} origin={origin} />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  color,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        active ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground",
      )}
    >
      {color ? (
        <span className="size-2 rounded-full" style={{ background: color }} />
      ) : null}
      {label}
    </button>
  );
}

function IssueList({
  issues,
  origin,
}: {
  issues: MapIssue[];
  origin: UserOrigin | null;
}) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No public issues in this filter yet. Report one to place the first pin.
      </p>
    );
  }

  return (
    <ul className="grid gap-2">
      {issues.map((issue) => (
        <li
          key={issue.id}
          className="flex flex-col gap-2 rounded-xl border bg-card px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-medium">{issue.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {CATEGORY_LABELS[issue.category]}
              {issue.area ? ` · ${issue.area}` : ""}
              {origin
                ? ` · ${formatDistance(
                    haversineKm(origin, {
                      lat: issue.latitude,
                      lng: issue.longitude,
                    }),
                  )}`
                : ""}
              {` · ${issue.affected} affected`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} />
            <Badge variant="secondary">{issue.affected} affected</Badge>
            <Link
              href={`/dashboard/complaints/${issue.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Open
            </Link>
            {!issue.isReporter ? (
              <SupportButton
                issueId={issue.id}
                alreadySupported={issue.supported}
              />
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
