import type { CityData } from "../types/globals.types";

interface NominatimResult {
  osm_id: number | string;
  osm_type: CityData["osmType"];
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  addresstype?: string;
  type: string;
  boundingbox?: string[];
  address?: { country?: string };
}

const NOMINATIM_URL = (
  import.meta.env.VITE_NOMINATIM_URL || "https://nominatim.openstreetmap.org"
).replace(/\/$/, "");
const CACHE_DURATION = 24 * 60 * 60 * 1000;
let lastRequestAt = 0;

async function waitForRequestSlot(signal: AbortSignal) {
  while (Date.now() - lastRequestAt < 1000) {
    signal.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        reject(signal.reason);
      };
      const timer = setTimeout(
        () => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        },
        Math.max(0, 1000 - (Date.now() - lastRequestAt))
      );
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }
  signal.throwIfAborted();
  lastRequestAt = Date.now();
}

export async function fetchCitySuggestions(
  query: string,
  signal: AbortSignal
): Promise<CityData[]> {
  signal.throwIfAborted();
  const search = query.trim();
  if (!search) return [];
  const cacheKey = `nominatim:${NOMINATIM_URL}:${search.toLowerCase()}`;
  let cachedCities: CityData[] | undefined;
  try {
    const stored = sessionStorage.getItem(cacheKey);
    if (stored) {
      const { expiresAt, cities } = JSON.parse(stored) as {
        expiresAt: number;
        cities: CityData[];
      };
      if (expiresAt > Date.now()) cachedCities = cities;
      else sessionStorage.removeItem(cacheKey);
    }
  } catch {
    // Searching also works in browsers that have disabled storage.
  }
  if (cachedCities) {
    if (!cachedCities.length) throw new Error("No cities found.");
    return cachedCities;
  }

  await waitForRequestSlot(signal);
  const params = new URLSearchParams({
    q: search,
    format: "jsonv2",
    layer: "address",
    limit: "5",
    addressdetails: "1",
    "accept-language": "en"
  });
  const response = await fetch(`${NOMINATIM_URL}/search?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)])
  });
  if (!response.ok)
    throw new Error(
      `City search returned HTTP ${response.status}. Try again in a moment.`
    );

  const data = (await response.json()) as NominatimResult[];
  if (!Array.isArray(data))
    throw new Error("City search returned an invalid response.");
  const cities = data
    .filter(
      (item) =>
        ["node", "way", "relation"].includes(item.osm_type) &&
        Number.isSafeInteger(Number(item.osm_id)) &&
        Number(item.osm_id) > 0
    )
    .map((item) => ({
      osmId: Number(item.osm_id),
      osmType: item.osm_type,
      display_name: item.display_name,
      name: item.name || item.display_name.split(",")[0],
      country: item.address?.country ?? "",
      type: item.addresstype ?? item.type,
      boundingbox: item.boundingbox ?? [],
      lat: String(item.lat),
      lon: String(item.lon)
    }));

  try {
    sessionStorage.setItem(
      cacheKey,
      JSON.stringify({ expiresAt: Date.now() + CACHE_DURATION, cities })
    );
  } catch {
    // The current results remain usable if browser storage is full or disabled.
  }
  if (!cities.length) throw new Error("No cities found.");
  return cities;
}
