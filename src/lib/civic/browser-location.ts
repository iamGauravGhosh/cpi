export type MapLocation = {
  lat: number;
  lng: number;
  address?: string;
  area?: string;
};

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

export async function cityHintLocation(): Promise<MapLocation | null> {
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
