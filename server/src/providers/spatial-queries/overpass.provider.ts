import { AppError } from "../../common/errors/AppError.ts";
import { osmFetch } from "../../common/http/osmFetch.ts";
import { chunk } from "../../helpers/arrayHelpers.ts";

import {
  filterHealthy,
  recordFailure,
  recordSuccess
} from "./circuitBreaker.ts";
import { OVERPASS_CONFIG, OVERPASS_INSTANCES } from "./config.ts";
import { getRankedInstanceIds } from "./priority.ts";

import type { OverpassInstance } from "./types.ts";
import type {
  OverpassResponse,
  RoadsQueryTarget
} from "../../types/roads.types.ts";

function coversCity(
  { coverage }: OverpassInstance,
  boundingbox: RoadsQueryTarget["boundingbox"]
) {
  if (!coverage) return true;
  if (!boundingbox) return false;
  const [south, north, west, east] = boundingbox.map(Number);
  return (
    south >= coverage.south &&
    north <= coverage.north &&
    west >= coverage.west &&
    east <= coverage.east
  );
}

/**
 * Queries the Overpass API with the specified query.
 * @param query
 * @returns
 */
export async function queryOverpass(
  query: string,
  signal: AbortSignal,
  boundingbox?: RoadsQueryTarget["boundingbox"]
): Promise<OverpassResponse> {
  const eligible = OVERPASS_INSTANCES.filter((instance) =>
    coversCity(instance, boundingbox)
  );
  const instanceById = new Map(
    eligible.map((instance) => [instance.id, instance])
  );

  const rankedIds = (await getRankedInstanceIds()).filter((id) =>
    instanceById.has(id)
  );

  const missingIds = [...instanceById.keys()].filter(
    (id) => !rankedIds.includes(id)
  );
  const regionalIds = new Set(
    eligible.filter((instance) => instance.coverage).map(({ id }) => id)
  );
  const orderedIds = [...rankedIds, ...missingIds].sort(
    (first, second) =>
      Number(regionalIds.has(first)) - Number(regionalIds.has(second))
  );

  const healthyIds = await filterHealthy(orderedIds);
  console.warn(healthyIds);

  if (healthyIds.length === 0) {
    console.warn(
      "[overpass] All eligible mirrors are temporarily excluded by the circuit breaker"
    );
    throw new AppError({
      statusCode: 502,
      errorCode: "OVERPASS_UNAVAILABLE",
      message:
        "The map data providers are temporarily unavailable. Try again in a moment."
    });
  }

  const batches = chunk(healthyIds, OVERPASS_CONFIG.raceSize);

  for (const batch of batches) {
    signal.throwIfAborted();
    const attempts = batch
      .map((id) => instanceById.get(id))
      .filter(
        (instance): instance is OverpassInstance => instance !== undefined
      )
      .map((instance) => {
        const controller = new AbortController();
        return {
          instanceId: instance.id,
          controller,
          promise: attemptQuery(instance, query, controller, signal)
        };
      });

    attempts.forEach((attempt) => attempt.promise.catch(() => {}));

    try {
      const winner = await Promise.any(
        attempts.map((attempt) => attempt.promise)
      );

      attempts.forEach((attempt) => {
        if (attempt.instanceId !== winner.instanceId)
          attempt.controller.abort();
      });

      await recordSuccess(winner.instanceId);
      return winner.data;
    } catch {
      signal.throwIfAborted();
      await Promise.all(batch.map((id) => recordFailure(id)));
    }
  }

  throw new AppError({
    statusCode: 502,
    errorCode: "OVERPASS_UNAVAILABLE",
    message:
      "The map data providers could not complete this request. Try again in a moment."
  });
}

// Helpers

interface QueryAttemptResult {
  instanceId: string;
  data: OverpassResponse;
}

/**
 * Attempts to query an Overpass instance with the specified query.
 * @param instance
 * @param query
 * @param controller
 * @returns
 */
async function attemptQuery(
  instance: OverpassInstance,
  query: string,
  controller: AbortController,
  signal: AbortSignal
): Promise<QueryAttemptResult> {
  const start = performance.now();
  const timeout = AbortSignal.timeout(OVERPASS_CONFIG.requestTimeoutMs);
  let response: Response | undefined;
  let reason = "network error";

  try {
    response = await osmFetch(new URL(instance.queryUrl), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: AbortSignal.any([controller.signal, signal, timeout])
    });

    if (!response.ok) {
      reason = `HTTP ${response.status} ${response.statusText}`.trim();
      void response.body?.cancel().catch(() => undefined);
      throw new Error(reason);
    }

    reason = "could not read response body";
    const data = await response.json();
    const body = data && typeof data === "object" ? data : null;
    const elements = body && "elements" in body ? body.elements : undefined;
    const remark = body && "remark" in body ? body.remark : undefined;
    if (!Array.isArray(elements) || remark) {
      reason = remark
        ? "Overpass reported a runtime error"
        : "missing elements array";
      if (
        typeof remark === "string" &&
        !instance.id.startsWith("overpass-extra-")
      ) {
        reason = remark.trim().slice(0, 300);
      }
      throw new Error(reason);
    }

    return { instanceId: instance.id, data: { ...body, elements } };
  } catch (error) {
    if (!signal.aborted && !controller.signal.aborted) {
      const cause = error instanceof Error ? error.cause : undefined;
      const networkCode =
        cause && typeof cause === "object" && "code" in cause
          ? cause.code
          : undefined;
      console.warn("[overpass] Mirror request failed", {
        mirror: instance.name,
        elapsedMs: Math.round(performance.now() - start),
        status: response?.status,
        contentType: response?.headers.get("content-type"),
        reason: timeout.aborted
          ? "request timed out"
          : error instanceof SyntaxError
            ? "invalid JSON"
            : reason,
        networkCode
      });
    }
    throw error;
  }
}
