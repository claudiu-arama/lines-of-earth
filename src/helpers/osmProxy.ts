import type {
  CityData,
  OverpassMirrorHealth,
  ResponseRoadsData
} from "../types/globals.types";

interface CitySuggestion {
  osm_id: CityData["osmId"];
  osm_type: CityData["osmType"];
  city: string;
  country: string;
  display_name?: string;
  type?: string;
  boundingbox?: string[];
  geolocation: { lat: number; lon: number };
}

async function fetchProxy<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.message ?? `The map API returned HTTP ${response.status}.`
    );
  }
  return response.json();
}

export async function fetchCitySuggestions(
  query: string,
  signal: AbortSignal
): Promise<CityData[]> {
  const params = new URLSearchParams({ q: query });
  const cities = await fetchProxy<CitySuggestion[]>(
    `/api/cities/search?${params}`,
    signal
  );
  return cities.map((city) => ({
    osmId: city.osm_id,
    osmType: city.osm_type,
    display_name:
      city.display_name ?? [city.city, city.country].filter(Boolean).join(", "),
    name: city.city,
    country: city.country,
    type: city.type ?? city.osm_type,
    boundingbox: city.boundingbox ?? [],
    lat: String(city.geolocation.lat),
    lon: String(city.geolocation.lon)
  }));
}

export function fetchOverpassHealth(signal: AbortSignal) {
  return fetchProxy<OverpassMirrorHealth[]>("/api/overpass/health", signal);
}

export function fetchCityRoads(
  city: CityData,
  signal: AbortSignal
): Promise<ResponseRoadsData> {
  const params = new URLSearchParams({
    osm_id: String(city.osmId),
    osm_type: city.osmType
  });
  if (city.boundingbox.length === 4) {
    params.set("bounding_box", city.boundingbox.join(","));
  }
  return fetchProxy<ResponseRoadsData>(`/api/roads?${params}`, signal);
}
