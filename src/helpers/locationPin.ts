import type { CanvasCoords, Position } from "../types/globals.types";

// The base path is 18 × 24 CSS pixels before the outline and size multiplier.
// Its tip at (0, 0) stays at the map position when the icon is resized.
export const LOCATION_PIN_PATH =
  "M0 0C-2 -4 -9 -10 -9 -15a9 9 0 0 1 18 0C9 -10 2 -4 0 0Z M3 -15a3 3 0 1 0 -6 0a3 3 0 1 0 6 0Z";
export const LOCATION_PIN_SIZE_MULTIPLIER = 1.5;
export const LOCATION_PIN_OUTLINE = "#fff";
export const LOCATION_PIN_OUTLINE_WIDTH = 1.5;

export const getPinCanvasPosition = (
  position: Position,
  camera: CanvasCoords
) => ({
  x: position.x * camera.scale + camera.x,
  y: position.y * camera.scale + camera.y
});
