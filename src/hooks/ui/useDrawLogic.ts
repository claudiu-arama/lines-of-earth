import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

import { LAYERS } from "constants/layerConfigs";
import { SCALE_BASE } from "constants/staticConstants";
import {
  getPinCanvasPosition,
  LOCATION_PIN_OUTLINE,
  LOCATION_PIN_OUTLINE_WIDTH,
  LOCATION_PIN_PATH,
  LOCATION_PIN_SIZE_MULTIPLIER
} from "helpers/locationPin";

import type {
  CanvasCoords,
  LocationPin,
  Themes
} from "../../types/globals.types";

type DrawProps = {
  pathObjects: Record<string, Path2D> | null;
  visibleLayers: Record<string, boolean>;
  layerColors: Record<string, string>;
  theme: Themes;
  locationPin: LocationPin | null;
};

let pinPath: Path2D | undefined;

function drawLocationPin(
  ctx: CanvasRenderingContext2D | null,
  pin: LocationPin | null,
  camera: CanvasCoords,
  dpr: number
) {
  if (!ctx || !pin) return;
  const { x, y } = getPinCanvasPosition(pin.position, camera);
  const path = (pinPath ??= new Path2D(LOCATION_PIN_PATH));
  const pinScale = dpr * LOCATION_PIN_SIZE_MULTIPLIER;
  ctx.save();
  ctx.setTransform(pinScale, 0, 0, pinScale, x * dpr, y * dpr);
  ctx.fillStyle = pin.color;
  ctx.strokeStyle = LOCATION_PIN_OUTLINE;
  ctx.lineWidth = LOCATION_PIN_OUTLINE_WIDTH;
  ctx.lineJoin = "round";
  ctx.fill(path, "evenodd");
  ctx.stroke(path);
  ctx.restore();
}

// Single place that decides the background, shared by drawFull and drawPan.
const resolveBackground = (
  layerColors: Record<string, string>,
  theme: Themes
) => layerColors.canvas || theme.colors.canvas;

const measureSurface = (surface: HTMLDivElement) => {
  const { width, height } = getComputedStyle(surface);
  return {
    width: parseFloat(width),
    height: parseFloat(height),
    dpr: window.devicePixelRatio || 1
  };
};

export const useDrawLogic = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  canvasSurfaceRef: React.RefObject<HTMLDivElement | null>,
  pathObjects: Record<string, Path2D> | null,
  transformRef: React.RefObject<CanvasCoords>,
  visibleLayers: Record<string, boolean>,
  layerColors: Record<string, string>,
  theme: Themes,
  locationPin: LocationPin | null = null
) => {
  const ctxRef = useRef<CanvasRenderingContext2D>(null);
  const offscreenRef = useRef<OffscreenCanvas | null>(null);
  const baseTransformRef = useRef<CanvasCoords | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDrawRef = useRef<{
    paths: Record<string, Path2D>;
    width: number;
    height: number;
    dpr: number;
  } | null>(null);

  const latestPropsRef = useRef<DrawProps>({
    pathObjects,
    visibleLayers,
    layerColors,
    theme,
    locationPin
  });
  latestPropsRef.current = {
    pathObjects,
    visibleLayers,
    layerColors,
    theme,
    locationPin
  };

  //expensive draw
  const drawFull = useCallback(() => {
    const canvas = canvasRef.current;
    const surface = canvasSurfaceRef.current;

    const {
      pathObjects: currentPaths,
      visibleLayers: currentVisible,
      layerColors: currentColors,
      theme: currentTheme
    } = latestPropsRef.current;

    if (!canvas || !surface || !currentPaths) return;

    const {
      width: displayWidth,
      height: displayHeight,
      dpr
    } = measureSurface(surface);
    if (!displayWidth || !displayHeight) return;

    const ctx = (ctxRef.current ??= canvas.getContext("2d"));
    const previousDraw = lastDrawRef.current;
    const transform = transformRef.current;
    if (previousDraw?.paths === currentPaths) {
      // Keep the map point under the center of the old canvas centered.
      transform.x += (displayWidth - previousDraw.width) / 2;
      transform.y += (displayHeight - previousDraw.height) / 2;
    } else {
      transform.x = displayWidth / 2;
      transform.y = displayHeight / 2;
    }

    const bitmapWidth = Math.round(displayWidth * dpr);
    const bitmapHeight = Math.round(displayHeight * dpr);

    const { scale, x, y } = transform;
    const multiplier = scale > SCALE_BASE ? 2 : 1;

    const targetWidth = bitmapWidth * multiplier;
    const targetHeight = bitmapHeight * multiplier;

    if (
      !offscreenRef.current ||
      offscreenRef.current.width !== targetWidth ||
      offscreenRef.current.height !== targetHeight
    ) {
      offscreenRef.current = new OffscreenCanvas(targetWidth, targetHeight);
    }
    const offscreen = offscreenRef.current;
    const offCtx = offscreen.getContext(
      "2d"
    ) as CanvasRenderingContext2D | null;

    offCtx?.clearRect(0, 0, targetWidth, targetHeight);
    if (offCtx) {
      offCtx.fillStyle = resolveBackground(currentColors, currentTheme);
    }
    offCtx?.fillRect(0, 0, targetWidth, targetHeight);

    const offsetX = multiplier > 1 ? Math.round(bitmapWidth / 2) : 0;
    const offsetY = multiplier > 1 ? Math.round(bitmapHeight / 2) : 0;

    offCtx?.save();
    offCtx?.translate(offsetX, offsetY);
    offCtx?.scale(dpr, dpr);
    offCtx?.translate(x, y);
    offCtx?.scale(scale, scale);

    // Water fill is drawn first, underneath every stroke. It ignores minScale
    if (offCtx && currentVisible.water && currentPaths.waterFill) {
      offCtx.save();
      offCtx.fillStyle = currentColors.water || currentTheme.colors.water;
      offCtx.globalAlpha = 1;
      offCtx.fill(currentPaths.waterFill, "nonzero");
      offCtx.restore();
    }

    if (offCtx) {
      offCtx.lineJoin = "round";
      offCtx.lineCap = "round";
    }

    for (const layer of LAYERS) {
      if (!currentVisible[layer.key] || scale <= layer.minScale) continue;
      const path = currentPaths[layer.key];
      if (!path) continue;
      if (offCtx) {
        offCtx.strokeStyle =
          currentColors[layer.key] || currentTheme.colors[layer.key];
        offCtx.lineWidth = Math.max(layer.weight / scale, 0.25);
      }
      offCtx?.stroke(path);
    }

    offCtx?.restore();

    if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
    if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;
    ctx?.clearRect(0, 0, bitmapWidth, bitmapHeight);
    ctx?.drawImage(
      offscreen,
      offsetX,
      offsetY,
      bitmapWidth,
      bitmapHeight,
      0,
      0,
      bitmapWidth,
      bitmapHeight
    );
    drawLocationPin(ctx, latestPropsRef.current.locationPin, transform, dpr);

    // Present the bitmap at the size it was drawn for, even while the frame resizes.
    if (previousDraw?.width !== displayWidth) {
      canvas.style.width = `${displayWidth}px`;
    }
    if (previousDraw?.height !== displayHeight) {
      canvas.style.height = `${displayHeight}px`;
    }

    baseTransformRef.current = { ...transformRef.current };
    lastDrawRef.current = {
      paths: currentPaths,
      width: displayWidth,
      height: displayHeight,
      dpr
    };
  }, [canvasRef, canvasSurfaceRef, transformRef]);
  //cheap-er draw
  const drawPan = useCallback(() => {
    const canvas = canvasRef.current;
    const camera = transformRef.current;
    const base = baseTransformRef.current;
    if (
      !canvas ||
      !offscreenRef.current ||
      !base ||
      base.scale !== camera.scale
    ) {
      drawFull();
      return;
    }

    const ctx = (ctxRef.current ??= canvas.getContext("2d"));
    const dpr = window.devicePixelRatio || 1;

    const dx = (camera.x - base.x) * dpr;
    const dy = (camera.y - base.y) * dpr;

    const multiplier = base.scale > SCALE_BASE ? 2 : 1;

    const offsetX = multiplier > 1 ? Math.round(canvas.width / 2) : 0;
    const offsetY = multiplier > 1 ? Math.round(canvas.height / 2) : 0;

    const sourceX = Math.round(offsetX - dx);
    const sourceY = Math.round(offsetY - dy);

    const { layerColors: currentColors, theme: currentTheme } =
      latestPropsRef.current;
    if (ctx) {
      ctx.fillStyle = resolveBackground(currentColors, currentTheme);
    }
    ctx?.fillRect(0, 0, canvas.width, canvas.height);

    ctx?.drawImage(
      offscreenRef.current,
      sourceX,
      sourceY,
      canvas.width,
      canvas.height,
      0,
      0,
      canvas.width,
      canvas.height
    );
    drawLocationPin(ctx, latestPropsRef.current.locationPin, camera, dpr);
  }, [canvasRef, transformRef, drawFull]);

  const drawScene = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    drawPan();
  }, [drawPan]);

  const drawSceneFull = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      timeoutRef.current = null;
      drawFull();
    }, 50);
  }, [drawFull]);

  useEffect(() => {
    ctxRef.current = null;
    offscreenRef.current = null;
    baseTransformRef.current = null;
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [canvasRef]);

  const redrawNow = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    drawFull();
  }, [drawFull]);

  // Redraw whenever anything that affects the picture changes.
  useLayoutEffect(() => {
    redrawNow();
  }, [pathObjects, visibleLayers, layerColors, theme, locationPin, redrawNow]);

  const redrawOnResize = useCallback(() => {
    const surface = canvasSurfaceRef.current;
    if (!surface || !latestPropsRef.current.pathObjects) return;

    const { width, height, dpr } = measureSurface(surface);
    if (!width || !height) return;

    const lastDraw = lastDrawRef.current;
    if (
      lastDraw?.width !== width ||
      lastDraw.height !== height ||
      lastDraw.dpr !== dpr
    ) {
      redrawNow();
    }
  }, [canvasSurfaceRef, redrawNow]);

  useLayoutEffect(() => {
    const surface = canvasSurfaceRef.current;
    if (!surface) return;

    const observer = new ResizeObserver(redrawOnResize);
    observer.observe(surface);
    window.addEventListener("resize", redrawOnResize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", redrawOnResize);
    };
  }, [canvasSurfaceRef, redrawOnResize]);

  return { drawScene, drawSceneFull, redrawOnResize, redrawNow };
};
