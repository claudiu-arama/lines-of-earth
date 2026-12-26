import { useEffect } from "react";

import { forEachMapPath } from "helpers/mapGeometry";

import type { ResponseRoads } from "../../types/globals.types";
import type { Dispatch, RefObject, SetStateAction } from "react";

export function usePrecalculatePaths(
  processedData: ResponseRoads | null,
  containerRef: RefObject<HTMLDivElement | null>,
  setPathObjects: Dispatch<SetStateAction<Record<string, Path2D> | null>>,
  resetZoom: (scale: number) => void,
  renderDurationRef: RefObject<number | null>
) {
  useEffect(() => {
    if (!processedData) {
      setPathObjects(null);
      return;
    }
    let cancelled = false;
    const startTime = performance.now();
    const { bounds } = processedData;
    const { clientWidth: width } =
      containerRef && containerRef.current
        ? containerRef.current
        : { clientWidth: 0 };

    const maxSpanLong = bounds.maxLat - bounds.minLat;
    const maxSpanLat = bounds.maxLon - bounds.minLon;
    const MaxSpan = maxSpanLong > maxSpanLat ? maxSpanLong : maxSpanLat;
    const scaleConstant = 0.0000018;
    const calculatedScale = (width / MaxSpan) * scaleConstant;

    const pathLayers = {
      waterFill: new Path2D(),
      water: new Path2D(),
      landmarks: new Path2D(),
      express: new Path2D(),
      arterial: new Path2D(),
      local: new Path2D(),
      service: new Path2D(),
      pedestrian: new Path2D(),
      nature: new Path2D(),
      transportation: new Path2D(),
      miscellaneous: new Path2D()
    };

    forEachMapPath(processedData, (layer, [first, ...rest], closed) => {
      const stroke = pathLayers[layer];
      const fill = layer === "water" && closed ? pathLayers.waterFill : null;
      stroke.moveTo(...first);
      fill?.moveTo(...first);
      for (const point of rest) {
        stroke.lineTo(...point);
        fill?.lineTo(...point);
      }
      if (closed) stroke.closePath();
      fill?.closePath();
    });

    if (!cancelled) {
      resetZoom(calculatedScale);
      setPathObjects(pathLayers);
      renderDurationRef.current =
        Math.round((performance.now() - startTime) * 100) / 100;
    }

    return () => {
      cancelled = true;
    };
  }, [
    processedData,
    containerRef,
    setPathObjects,
    resetZoom,
    renderDurationRef
  ]);
}
