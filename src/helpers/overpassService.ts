import { buildRoadsQuery } from "../../server/src/helpers/overpassHelpers";

import type { RoadsQueryTarget } from "../../server/src/types/roads.types";
import type {
  CityData,
  OverpassMirrorHealth,
  ResponseRoadsData
} from "../types/globals.types";

type Mirror = {
  id: string;
  name: string;
  api: string;
  coverage?: { south: number; north: number; west: number; east: number };
  latencyMs: number | null;
  checkedAt: number | null;
  httpStatus: number | null;
  failures: number[];
  cooldownUntil: number;
};

const mirrors: Mirror[] = [
  {
    id: "overpass-private-coffee",
    name: "overpass.private.coffee",
    api: "https://overpass.private.coffee/api"
  },
  {
    id: "overpass-vk",
    name: "maps.vk.com",
    api: "https://maps.vk.com/osm/tools/overpass/api"
  },
  {
    id: "overpass-dresel-europe",
    name: "Dresel Europe",
    api: "https://ovp.dresel.systems/api",
    coverage: { south: 38, north: 70, west: -12, east: 35 }
  },
  {
    id: "overpass-dresel-north-america",
    name: "Dresel North America",
    api: "https://ovp.dresel.systems/api-na",
    coverage: { south: 28, north: 65, west: -135, east: -55 }
  }
].map((mirror) => ({
  ...mirror,
  latencyMs: null,
  checkedAt: null,
  httpStatus: null,
  failures: [],
  cooldownUntil: 0
}));

const PROBE_INTERVAL = 120000;
const REQUEST_TIMEOUT = 60000;
const FAILURE_WINDOW = 60000;
let lastProbeAt = 0;
let pendingProbe: Promise<void> | null = null;

const recentFailures = (mirror: Mirror) =>
  mirror.failures.filter((time) => time > Date.now() - FAILURE_WINDOW);

function recordFailure(mirror: Mirror) {
  mirror.failures = [...recentFailures(mirror), Date.now()];
  if (mirror.failures.length >= 3) mirror.cooldownUntil = Date.now() + 30000;
}

async function checkMirror(mirror: Mirror) {
  const start = performance.now();
  mirror.latencyMs = null;
  mirror.httpStatus = null;
  try {
    const response = await fetch(`${mirror.api}/status`, {
      signal: AbortSignal.timeout(5000)
    });
    mirror.httpStatus = response.status;
    if (
      response.ok &&
      !/html|xml/i.test(response.headers.get("content-type") ?? "")
    ) {
      mirror.latencyMs = performance.now() - start;
    }
    void response.body?.cancel().catch(() => undefined);
  } catch {
    // An unsuccessful status probe does not prevent trying the interpreter.
  }
  mirror.checkedAt = Date.now();
}

export async function fetchOverpassHealth(
  signal: AbortSignal
): Promise<OverpassMirrorHealth[]> {
  signal.throwIfAborted();
  if (!pendingProbe && Date.now() - lastProbeAt >= PROBE_INTERVAL) {
    pendingProbe = Promise.all(mirrors.map(checkMirror))
      .then(() => {
        lastProbeAt = Date.now();
      })
      .finally(() => {
        pendingProbe = null;
      });
  }
  await pendingProbe;
  signal.throwIfAborted();
  return mirrors.map(
    ({
      id,
      name,
      latencyMs,
      checkedAt,
      httpStatus,
      cooldownUntil,
      failures
    }) => ({
      id,
      name,
      latencyMs,
      checkedAt,
      httpStatus,
      cooldownMs: Math.max(0, cooldownUntil - Date.now()),
      recentFailures: failures.filter(
        (time) => time > Date.now() - FAILURE_WINDOW
      ).length
    })
  );
}

function coversCity(mirror: Mirror, bounds: RoadsQueryTarget["boundingbox"]) {
  if (!mirror.coverage) return true;
  if (!bounds) return false;
  const [south, north, west, east] = bounds.map(Number);
  return (
    south >= mirror.coverage.south &&
    north <= mirror.coverage.north &&
    west >= mirror.coverage.west &&
    east <= mirror.coverage.east
  );
}

async function queryOverpass(
  target: RoadsQueryTarget,
  signal: AbortSignal
): Promise<ResponseRoadsData> {
  const eligible = mirrors
    .filter(
      (mirror) =>
        coversCity(mirror, target.boundingbox) &&
        mirror.cooldownUntil <= Date.now()
    )
    .sort(
      (a, b) =>
        Number(!!a.coverage) - Number(!!b.coverage) ||
        (a.latencyMs ?? Infinity) - (b.latencyMs ?? Infinity)
    );
  const query = buildRoadsQuery(target);

  for (const mirror of eligible) {
    signal.throwIfAborted();
    try {
      const response = await fetch(`${mirror.api}/interpreter`, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT)])
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as ResponseRoadsData & {
        remark?: string;
      };
      if (!data || !Array.isArray(data.elements) || data.remark)
        throw new Error(data?.remark || "Invalid Overpass response");
      mirror.cooldownUntil = 0;
      return data;
    } catch (error) {
      signal.throwIfAborted();
      recordFailure(mirror);
      console.warn(`Overpass mirror ${mirror.name} failed:`, error);
    }
  }
  throw new Error(
    "The map data providers could not complete this request. Try again in a moment."
  );
}

export async function fetchCityRoads(
  city: CityData,
  signal: AbortSignal
): Promise<ResponseRoadsData> {
  let boundingbox: RoadsQueryTarget["boundingbox"];
  if (city.boundingbox.length === 4) {
    const [south, north, west, east] = city.boundingbox.map(Number);
    if (
      city.boundingbox.every(
        (part) => part.trim() && Number.isFinite(Number(part))
      ) &&
      south >= -90 &&
      north <= 90 &&
      south < north &&
      west >= -180 &&
      east <= 180 &&
      west < east
    ) {
      boundingbox = city.boundingbox as [string, string, string, string];
    }
  }
  if (!boundingbox && city.osmType === "node")
    throw new Error("No valid map bounds found for this location.");

  const target: RoadsQueryTarget = {
    osm_id: city.osmId,
    osm_type: city.osmType,
    boundingbox
  };
  let data = await queryOverpass(target, signal);
  if (!data.elements.length && target.osm_type !== "node" && boundingbox) {
    data = await queryOverpass({ ...target, osm_type: "node" }, signal);
  }
  if (!data.elements.length)
    throw new Error("No road data found for the provided area.");
  return data;
}
