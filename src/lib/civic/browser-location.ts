import { cityHintLocationAction } from "@/lib/civic/actions";

export type MapLocation = {
  lat: number;
  lng: number;
  address?: string;
  area?: string;
};

const CITY_HINT_CACHE_KEY = "civic:city-hint-v1";
const CITY_HINT_CACHE_MS = 30 * 60 * 1000;

export function isGeolocationError(
  error: unknown,
): error is GeolocationPositionError {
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

function coordsToLocation(coords: GeolocationCoordinates): MapLocation {
  return { lat: coords.latitude, lng: coords.longitude };
}

function readCityHintCache(): MapLocation | null {
  try {
    const raw = sessionStorage.getItem(CITY_HINT_CACHE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { lat: unknown; lng: unknown; at: unknown };
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > CITY_HINT_CACHE_MS) {
      return null;
    }
    const lat = Number(parsed.lat);
    const lng = Number(parsed.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return null;
    }
    return { lat, lng };
  } catch {
    return null;
  }
}

function writeCityHintCache(location: MapLocation) {
  try {
    sessionStorage.setItem(
      CITY_HINT_CACHE_KEY,
      JSON.stringify({ lat: location.lat, lng: location.lng, at: Date.now() }),
    );
  } catch {
    // Ignore quota / private-mode failures.
  }
}

function coordsFromUnknown(
  data: unknown,
  latKey: string,
  lngKey: string,
): MapLocation | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (record.success === false || record.error === true) {
    return null;
  }
  const lat = Number(record[latKey]);
  const lng = Number(record[lngKey]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { lat, lng };
}

async function fetchCityHint(
  url: string,
  latKey: string,
  lngKey: string,
): Promise<MapLocation | null> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      return null;
    }
    return coordsFromUnknown(await response.json(), latKey, lngKey);
  } catch {
    return null;
  }
}

export async function cityHintLocation(): Promise<MapLocation | null> {
  const cached = readCityHintCache();
  if (cached) {
    return cached;
  }

  try {
    const hint = await cityHintLocationAction();
    if (hint) {
      writeCityHintCache(hint);
      return hint;
    }
  } catch {
    // Fall through to browser IP lookup when the action is unavailable.
  }

  const hint =
    (await fetchCityHint("https://ipwho.is/", "latitude", "longitude")) ??
    (await fetchCityHint("https://ipapi.co/json/", "latitude", "longitude"));
  if (hint) {
    writeCityHintCache(hint);
  }
  return hint;
}

export async function readBrowserLocation(): Promise<MapLocation> {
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
