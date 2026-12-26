export interface OverpassInstance {
  id: string;
  name: string;
  queryUrl: string;
  statusUrl: string;
  coverage?: { south: number; north: number; west: number; east: number };
}

export interface OverpassConfig {
  raceSize: number;
  requestTimeoutMs: number;
  probeTimeoutMs: number;
  failureThreshold: number;
  failureWindowMs: number;
  openStateTtlMs: number;
  priorityCacheTtlMs: number;
}
