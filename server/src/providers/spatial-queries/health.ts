import { getCircuitStatus } from "./circuitBreaker.ts";
import { OVERPASS_INSTANCES } from "./config.ts";
import { getProbeResults } from "./priority.ts";

export async function getOverpassHealth() {
  const probes = await getProbeResults();
  return Promise.all(
    OVERPASS_INSTANCES.map(async (instance) => {
      const probe = probes.find(({ id }) => id === instance.id);
      return {
        id: instance.id,
        name: instance.name,
        latencyMs: probe?.rttMs ?? null,
        checkedAt: probe?.checkedAt ?? null,
        httpStatus: probe?.httpStatus ?? null,
        ...(await getCircuitStatus(instance.id))
      };
    })
  );
}
