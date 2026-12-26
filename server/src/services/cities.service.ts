import { AppError } from "../common/errors/AppError.ts";
import { redisClient } from "../common/redis/redisClient.ts";
import { isNonEmptyArray } from "../helpers/arrayHelpers.ts";
import { nominatimProvider } from "../providers/geocoding/nominatim.provider.ts";

import type { GeocodingResult } from "../providers/geocoding/geocoding.types.ts";

export async function fetchCitySuggestions(query: string) {
  const search = query.trim();
  const cacheKey = `nominatim:search:${search.toLowerCase()}`;
  const cached = await redisClient.get(cacheKey);
  let results: GeocodingResult[];

  if (cached !== null) {
    results = JSON.parse(cached) as GeocodingResult[];
  } else {
    const slot = await redisClient.set(
      "nominatim:request-slot",
      "1",
      "PX",
      1000,
      "NX"
    );
    if (!slot) {
      throw new AppError({
        statusCode: 429,
        errorCode: "GEOCODING_RATE_LIMIT",
        message: "City search is temporarily busy. Try again in a moment."
      });
    }

    results = await nominatimProvider.search(search);
    await redisClient.set(cacheKey, JSON.stringify(results), "EX", 86400);
  }

  // Empty results
  if (!isNonEmptyArray(results)) {
    throw new AppError({
      statusCode: 404,
      errorCode: "CITIES_NOT_FOUND",
      message: "No city suggestions found for the provided query."
    });
  }

  return results;
}
