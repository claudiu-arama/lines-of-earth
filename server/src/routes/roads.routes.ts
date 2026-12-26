import { Router } from "express";

import { AppError } from "../common/errors/AppError.ts";
import { isNonEmptyString } from "../helpers/stringHelpers.ts";
import { fetchRoadsData } from "../services/roads.service.ts";
import { OSM_TYPES } from "../types/osm.types.ts";

import type { OsmType } from "../types/osm.types.ts";
import type { RoadsQueryTarget } from "../types/roads.types.ts";

const router = Router();

const isOsmType = (value: unknown): value is OsmType =>
  typeof value === "string" && (OSM_TYPES as readonly string[]).includes(value);

router.get("/", async (req, res) => {
  const { osm_id, osm_type, bounding_box } = req.query;

  const osmId = Number(osm_id);

  if (!isNonEmptyString(osm_id) || !Number.isSafeInteger(osmId) || osmId <= 0) {
    throw new AppError({
      statusCode: 400,
      errorCode: "INVALID_QUERY_PARAMETER",
      message: "Query parameter 'osm_id' must be a valid integer."
    });
  }

  if (!isOsmType(osm_type)) {
    throw new AppError({
      statusCode: 400,
      errorCode: "INVALID_QUERY_PARAMETER",
      message:
        "Query parameter 'osm_type' must be one of 'node', 'way', or 'relation'."
    });
  }

  // Node results require bounds. Ways and relations can use them as a fallback.
  let boundingbox: [string, string, string, string] | undefined;

  if (osm_type === "node" || bounding_box !== undefined) {
    if (!isNonEmptyString(bounding_box)) {
      throw new AppError({
        statusCode: 400,
        errorCode: "INVALID_QUERY_PARAMETER",
        message:
          "Query parameter 'bounding_box' is required when 'osm_type' is 'node'."
      });
    }

    const boundingBoxParts = bounding_box.split(",").map((part) => part.trim());
    const [south, north, west, east] = boundingBoxParts.map(Number);

    if (
      boundingBoxParts.length !== 4 ||
      boundingBoxParts.some(
        (part) => part === "" || !Number.isFinite(Number(part))
      ) ||
      south < -90 ||
      north > 90 ||
      south >= north ||
      west < -180 ||
      east > 180 ||
      west >= east
    ) {
      throw new AppError({
        statusCode: 400,
        errorCode: "INVALID_QUERY_PARAMETER",
        message:
          "Query parameter 'bounding_box' must contain valid south,north,west,east coordinates."
      });
    }

    boundingbox = boundingBoxParts as [string, string, string, string];
  }

  const target: RoadsQueryTarget = {
    osm_id: osmId,
    osm_type,
    boundingbox
  };

  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  try {
    const data = await fetchRoadsData(target, controller.signal);
    if (!controller.signal.aborted) res.json(data);
  } catch (error) {
    if (!controller.signal.aborted) throw error;
  }
});

export default router;
