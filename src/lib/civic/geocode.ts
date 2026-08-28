import "server-only";

export type ReverseGeocodeResult = {
  address: string;
  area?: string;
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
