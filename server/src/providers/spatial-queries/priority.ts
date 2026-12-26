import { osmFetch } from "../../common/http/osmFetch.ts";
import { redisClient } from "../../common/redis/redisClient.ts";

import { OVERPASS_CONFIG, OVERPASS_INSTANCES } from "./config.ts";

import type { OverpassInstance } from "./types.ts";

const RANKING_KEY = "overpass:latency:ranking";
const PROBE_RESULTS_KEY = "overpass:health:probes";
const PROBE_LOCK_KEY = "overpass:latency:probe-lock";
const PROBE_LOCK_TTL_MS = 10000;

interface ProbeResult {
  id: string;
  rttMs: number | null;
  checkedAt: number;
  httpStatus: number | null;
}

/**
 * Probes an Overpass instance to measure its latency.
 * @param instance OverpassInstance - The Overpass instance to probe.
 * @returns The result of the probe, including unsuccessful checks.
 */
export async function probeInstance(
  instance: OverpassInstance
): Promise<ProbeResult> {
  const start = performance.now();

  try {
    const response = await osmFetch(new URL(instance.statusUrl), {
      signal: AbortSignal.timeout(OVERPASS_CONFIG.probeTimeoutMs)
    });

    const rttMs = performance.now() - start;
    const type = response.headers.get("content-type") ?? "";
    const validStatus = response.ok && !/html|xml/i.test(type);
    void response.body?.cancel().catch(() => undefined);

    return {
      id: instance.id,
      rttMs: validStatus ? rttMs : null,
      checkedAt: Date.now(),
      httpStatus: response.status
    };
  } catch {
    return {
      id: instance.id,
      rttMs: null,
      checkedAt: Date.now(),
      httpStatus: null
    };
  }
}

/**
 * Refreshes the latency ranking of Overpass instances.
 * @returns Promise<void> - A promise that resolves when the ranking is refreshed.
 */
export async function refreshRanking(): Promise<void> {
  const acquired = await redisClient
    .set(PROBE_LOCK_KEY, "1", "PX", PROBE_LOCK_TTL_MS, "NX")
    .catch(() => null);

  if (!acquired) return;

  try {
    // Another request may have refreshed the cache before we acquired the lock.
    if (await redisClient.exists(PROBE_RESULTS_KEY)) return;
    const results = await Promise.all(OVERPASS_INSTANCES.map(probeInstance));

    const ttl = Math.ceil(OVERPASS_CONFIG.priorityCacheTtlMs / 1000);
    const pipeline = redisClient.multi();
    pipeline.del(RANKING_KEY);
    results.forEach(({ id, rttMs }) => {
      if (rttMs !== null) pipeline.zadd(RANKING_KEY, rttMs, id);
    });
    pipeline.expire(RANKING_KEY, ttl);
    pipeline.set(PROBE_RESULTS_KEY, JSON.stringify(results), "EX", ttl);

    await pipeline.exec();
  } catch (error) {
    console.error("Overpass latency probe failed:", error);
  } finally {
    await redisClient.del(PROBE_LOCK_KEY).catch(() => {});
  }
}

export async function getProbeResults(): Promise<ProbeResult[]> {
  const cached = await redisClient.get(PROBE_RESULTS_KEY);
  if (cached) return JSON.parse(cached) as ProbeResult[];

  void refreshRanking();
  return [];
}

/**
 * Retrieves the IDs of Overpass instances ordered by their latency.
 * @returns Promise<string[]> - A promise that resolves to the IDs of Overpass instances ordered by their latency.
 */
export async function getRankedInstanceIds(): Promise<string[]> {
  try {
    const ranked = await redisClient.zrange(RANKING_KEY, 0, "-1");

    if (ranked.length > 0) return ranked;

    if (!(await redisClient.exists(PROBE_RESULTS_KEY))) void refreshRanking();

    return OVERPASS_INSTANCES.map((instance) => instance.id);
  } catch (error) {
    console.error("Failed to read Overpass latency ranking:", error);
    return OVERPASS_INSTANCES.map((instance) => instance.id);
  }
}
