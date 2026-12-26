import { useQuery } from "@tanstack/react-query";

import { responseRoads } from "helpers/formatCityHelper";
import { fetchCityRoads } from "helpers/overpassService";

import type { CityData } from "../../types/globals.types";
import type { RefObject } from "react";

export function useRoadsData(
  city: CityData | null,
  fetchDurationRef: RefObject<number | null>
) {
  return useQuery({
    queryKey: ["roads", city?.osmType, city?.osmId, city?.boundingbox],
    enabled: city !== null,
    queryFn: async ({ signal }) => {
      if (!city) throw new Error("No city selected");
      const start = performance.now();
      const data = await fetchCityRoads(city, signal);
      fetchDurationRef.current =
        Math.round((performance.now() - start) * 100) / 100;
      return responseRoads(data);
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 3 * 60 * 1000,
    retry: false,
    throwOnError: false
  });
}
