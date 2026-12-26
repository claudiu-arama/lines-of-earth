import { useQuery } from "@tanstack/react-query";

import { fetchOverpassHealth } from "helpers/overpassService";

import styles from "./OverpassHealthPanel.module.scss";

export function OverpassHealthPanel() {
  const { data, isError } = useQuery({
    queryKey: ["overpass-health"],
    queryFn: ({ signal }) => fetchOverpassHealth(signal),
    retry: false,
    staleTime: 5000,
    refetchInterval: (query) =>
      query.state.data?.some(({ checkedAt }) => checkedAt === null)
        ? 3000
        : 10000
  });

  const mirrors = isError ? undefined : data;
  const latencies = (mirrors ?? []).flatMap(({ latencyMs, cooldownMs }) =>
    latencyMs !== null && cooldownMs === 0 ? [latencyMs] : []
  );
  const available = mirrors?.some(({ checkedAt }) => checkedAt !== null)
    ? latencies.length
    : "—";
  const fastest = latencies.length ? Math.round(Math.min(...latencies)) : "—";

  return (
    <aside className={styles.panel} aria-label="City data mirrors">
      <div>
        City data mirrors:{" "}
        <strong>
          {available}/{mirrors?.length ?? "—"}
        </strong>
      </div>
      <div className={styles.ping}>Ping: {fastest} ms fastest</div>
    </aside>
  );
}
