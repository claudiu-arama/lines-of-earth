import type { OverpassConfig, OverpassInstance } from "./types.ts";

const publicInstances: OverpassInstance[] = [
  {
    id: "overpass-private-coffee",
    name: "overpass.private.coffee",
    queryUrl: "https://overpass.private.coffee/api/interpreter",
    statusUrl: "https://overpass.private.coffee/api/status"
  },
  {
    id: "overpass-vk",
    name: "maps.vk.com",
    queryUrl: "https://maps.vk.com/osm/tools/overpass/api/interpreter",
    statusUrl: "https://maps.vk.com/osm/tools/overpass/api/status"
  },
  // Use conservative bounds within each extract. Cities near the extract
  // boundaries still use the worldwide mirrors.
  {
    id: "overpass-dresel-europe",
    name: "ovp.dresel.systems (Europe)",
    queryUrl: "https://ovp.dresel.systems/api/interpreter",
    statusUrl: "https://ovp.dresel.systems/api/status",
    coverage: { south: 38, north: 70, west: -12, east: 35 }
  },
  {
    id: "overpass-dresel-north-america",
    name: "ovp.dresel.systems (North America)",
    queryUrl: "https://ovp.dresel.systems/api-na/interpreter",
    statusUrl: "https://ovp.dresel.systems/api-na/status",
    coverage: { south: 28, north: 65, west: -135, east: -55 }
  }
];

const configuredInstances = (process.env.OVERPASS_EXTRA_API_URLS ?? "")
  .split(",")
  .map((url) => url.trim())
  .filter(Boolean);

export const OVERPASS_INSTANCES = [...publicInstances];

for (const [index, rawUrl] of configuredInstances.entries()) {
  const queryUrl = URL.canParse(rawUrl) ? new URL(rawUrl) : null;
  if (
    !queryUrl ||
    !["http:", "https:"].includes(queryUrl.protocol) ||
    !queryUrl.pathname.endsWith("/interpreter") ||
    queryUrl.username ||
    queryUrl.password ||
    queryUrl.hash
  ) {
    console.warn(
      `[overpass] Invalid URL at OVERPASS_EXTRA_API_URLS entry ${index + 1}`
    );
    continue;
  }
  if (
    OVERPASS_INSTANCES.some((instance) => instance.queryUrl === queryUrl.href)
  ) {
    continue;
  }

  const statusUrl = new URL(queryUrl);
  statusUrl.pathname = statusUrl.pathname.replace(/\/interpreter$/, "/status");
  OVERPASS_INSTANCES.push({
    id: `overpass-extra-${index + 1}`,
    name: queryUrl.hostname,
    queryUrl: queryUrl.href,
    statusUrl: statusUrl.href
  });
}

export const OVERPASS_CONFIG: OverpassConfig = {
  raceSize: 1,
  requestTimeoutMs: 60000,
  probeTimeoutMs: 5000,
  failureThreshold: 3,
  failureWindowMs: 60000,
  openStateTtlMs: 30000,
  priorityCacheTtlMs: 120000
};
