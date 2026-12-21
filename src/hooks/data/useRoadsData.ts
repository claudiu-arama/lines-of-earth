import { useQuery } from "@tanstack/react-query";

import { arrayofAPIs as api } from "constants/apis";
import { recursiveFetch } from "helpers/overpassService";
import { getRoadsQuery } from "helpers/queryHelpers";

import type {
  CityData,
  ResponseRoads,
  ResponseRoadsData
} from "../../types/globals.types";
import type { QueryClient } from "@tanstack/react-query";

// TODO: replace `any` with proper types
export const useRoadsData = (
  queryCity: CityData | null,
  responseRoads: (data: ResponseRoadsData) => ResponseRoads,
  options: any,
  setMirrorIndex: React.Dispatch<React.SetStateAction<number | null>>,
  fetchDurationRef: React.RefObject<number | null>,
  queryClient: QueryClient
) => {
  return useQuery<ResponseRoads>({
    queryKey: ["roads", queryCity?.areaId ?? null],
    queryFn: async ({ signal }) => {
      if (!queryCity) throw new Error("No city selected");
      const rawResonse = await recursiveFetch(
        api,
        getRoadsQuery(queryCity),
        0,
        null,
        setMirrorIndex as React.Dispatch<React.SetStateAction<number | null>>,
        signal,
        performance.now(),
        fetchDurationRef,
        queryClient,
        queryCity
      );
      return responseRoads(rawResonse);
    },
    ...options,
    retry: false,
    throwOnError: false,
    structuralSharing: false
  });
};
