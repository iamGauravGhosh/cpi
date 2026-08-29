import "server-only";

import { headers } from "next/headers";

export type ReverseGeocodeResult = {
  address: string;
  area?: string;
};

export type CityHint = {
  lat: number;
  lng: number;
};

const AREA_KEYS = [
  "suburb",
  "neighbourhood",
  "city_district",
  "quarter",
  "village",
  "town",
  "city",
] as const;

type NominatimReverse = {
  display_name?: string;
  address?: Partial<Record<string, string>>;
};

let lastNominatimAt = 0;
let nominatimQueue: Promise<void> = Promise.resolve();

function enqueueNominatim() {
  const run = async () => {
    const wait = 1100 - (Date.now() - lastNominatimAt);
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    lastNominatimAt = Date.now();
  };
  nominatimQueue = nominatimQueue.then(run, run);
  return nominatimQueue;
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", lat.toFixed(5));
  url.searchParams.set("lon", lng.toFixed(5));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "18");
  url.searchParams.set("accept-language", "en-IN,en");

  await enqueueNominatim();

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "CivicResolve/1.0 (civic grievance platform)",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as NominatimReverse;
  const address = data.display_name?.trim();
  if (!address) {
    return null;
  }

  const area = AREA_KEYS.map((key) => data.address?.[key]).find(Boolean);

  return { address, area };
}

function firstPublicIp(value: string | null): string | null {
  if (!value) {
    return null;
  }
  for (const part of value.split(",")) {
    const ip = part.trim();
    if (ip && !isPrivateIp(ip)) {
      return ip;
    }
  }
  return null;
}

function isPrivateIp(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/i, "");
  if (
    v4 === "127.0.0.1" ||
    v4 === "0.0.0.0" ||
    v4 === "::1" ||
    v4 === "localhost"
  ) {
    return true;
  }
  if (
    v4.startsWith("10.") ||
    v4.startsWith("192.168.") ||
    v4.startsWith("169.254.")
  ) {
    return true;
  }
  const match = /^172\.(\d+)\./.exec(v4);
  if (match) {
    const second = Number(match[1]);
    if (second >= 16 && second <= 31) {
      return true;
    }
  }
  const lower = v4.toLowerCase();
  return (
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80:")
  );
}

function coordsFromUnknown(
  data: unknown,
  latKey: string,
  lngKey: string,
): CityHint | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (record.success === false || record.error === true) {
    return null;
  }
  if (record.status && record.status !== "success") {
    return null;
  }
  const lat = Number(record[latKey]);
  const lng = Number(record[lngKey]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { lat, lng };
}

async function lookupIpCity(ip: string | null): Promise<CityHint | null> {
  const whoUrl = ip
    ? `https://ipwho.is/${encodeURIComponent(ip)}`
    : "https://ipwho.is/";
  try {
    const response = await fetch(whoUrl, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const hint = coordsFromUnknown(
        await response.json(),
        "latitude",
        "longitude",
      );
      if (hint) {
        return hint;
      }
    }
  } catch {
    // Try ip-api next.
  }

  const apiUrl = ip
    ? `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,lat,lon`
    : "http://ip-api.com/json/?fields=status,lat,lon";
  try {
    const response = await fetch(apiUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      return null;
    }
    return coordsFromUnknown(await response.json(), "lat", "lon");
  } catch {
    return null;
  }
}

export async function lookupRequestCity(): Promise<CityHint | null> {
  const headerList = await headers();
  const ip =
    firstPublicIp(headerList.get("cf-connecting-ip")) ??
    firstPublicIp(headerList.get("x-real-ip")) ??
    firstPublicIp(headerList.get("x-forwarded-for"));
  return lookupIpCity(ip);
}
