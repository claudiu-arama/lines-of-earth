import { AppError } from "../common/errors/AppError.ts";
import { isNonEmptyArray } from "../helpers/arrayHelpers.ts";
import { buildRoadsQuery } from "../helpers/overpassHelpers.ts";
import { queryOverpass } from "../providers/spatial-queries/overpass.provider.ts";

import type { RoadsQueryTarget } from "../types/roads.types.ts";

export async function fetchRoadsData(
  target: RoadsQueryTarget,
  signal: AbortSignal
) {
  const query = buildRoadsQuery(target);
  let data = await queryOverpass(query, signal, target.boundingbox);

  if (
    !data.elements.length &&
    target.osm_type !== "node" &&
    target.boundingbox
  ) {
    data = await queryOverpass(
      buildRoadsQuery({ ...target, osm_type: "node" }),
      signal,
      target.boundingbox
    );
  }

  if (!isNonEmptyArray(data?.elements)) {
    throw new AppError({
      statusCode: 404,
      errorCode: "ROADS_NOT_FOUND",
      message: "No road data found for the provided area."
    });
  }

  return data;
}
