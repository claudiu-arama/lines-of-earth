import { OSM_TYPES } from "../../types/osm.types.ts";

import { createGeocodingProvider } from "./createGeocodingProvider.ts";

import type { OsmType } from "../../types/osm.types.ts";

interface NominatimResult {
  place_id: number;
  osm_type: OsmType;
  osm_id: number | string;
  name?: string;
  display_name: string;
  addresstype?: string;
  type: string;
  address?: { country?: string };
  lat: string;
  lon: string;
  boundingbox: [string, string, string, string];
}

export const nominatimProvider = createGeocodingProvider<NominatimResult[]>({
  name: "nominatim",
  baseUrl: process.env.NOMINATIM_URL ?? "https://nominatim.openstreetmap.org",
  searchPath: "/search",
  buildSearchParams: (query, limit = 5) => ({
    q: query,
    format: "jsonv2",
    layer: "address",
    limit: String(limit),
    addressdetails: "1",
    "accept-language": "en"
  }),
  parseData: (data) =>
    data
      .filter(
        (item) =>
          OSM_TYPES.includes(item.osm_type) &&
          Number.isSafeInteger(Number(item.osm_id)) &&
          Number(item.osm_id) > 0
      )
      .map((item) => ({
        place_id: String(item.place_id),
        city: item.name || item.display_name.split(",")[0],
        country: item.address?.country ?? "",
        display_name: item.display_name,
        type: item.addresstype ?? item.type,
        osm_id: Number(item.osm_id),
        osm_type: item.osm_type,
        boundingbox: item.boundingbox,
        geolocation: { lat: Number(item.lat), lon: Number(item.lon) }
      }))
});
