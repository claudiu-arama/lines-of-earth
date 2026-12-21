import { LAYER_MAPPING_SETS } from "constants/layerConfigs";

import { projectCoordinateToMeters } from "./locationHelpers";
import { simplifyPath } from "./mathHelpers";

import type { Point } from "./utilities";
import type { ResponseRoads } from "../types/globals.types";

const layerPriority = [
  "water",
  "landmarks",
  "express",
  "arterial",
  "local",
  "service",
  "pedestrian",
  "nature",
  "transportation"
] as const;

type MapLayer = (typeof layerPriority)[number] | "miscellaneous";

const layerByType = new Map<string, MapLayer>();
for (const layer of layerPriority) {
  for (const type of LAYER_MAPPING_SETS[layer]) {
    if (!layerByType.has(type)) layerByType.set(type, layer);
  }
}

export function forEachMapPath(
  { roads, bounds }: ResponseRoads,
  visit: (layer: MapLayer, points: Point[], closed: boolean) => void
) {
  const centerLat = (bounds.minLat + bounds.maxLat) / 2;
  const centerLon = (bounds.minLon + bounds.maxLon) / 2;

  for (const { coordinates, type, isClosed } of roads) {
    if (coordinates.length < 2) continue;
    const points = simplifyPath(
      coordinates.map(([lat, lon]) =>
        projectCoordinateToMeters(lat, lon, centerLat, centerLon, 5)
      ),
      2
    );
    visit(layerByType.get(type) ?? "miscellaneous", points, isClosed);
  }
}
