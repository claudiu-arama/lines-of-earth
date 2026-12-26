import { FRAME_CONFIG, LAYERS } from "constants/layerConfigs";
import { PERCENT_45 } from "constants/staticConstants";

import {
  getPinCanvasPosition,
  LOCATION_PIN_OUTLINE,
  LOCATION_PIN_OUTLINE_WIDTH,
  LOCATION_PIN_PATH,
  LOCATION_PIN_SIZE_MULTIPLIER
} from "./locationPin";
import { forEachMapPath } from "./mapGeometry";

import type {
  CanvasCoords,
  CityData,
  LocationPin,
  ResponseRoads,
  Themes
} from "../types/globals.types";
import type { LayerList } from "../types/label.types";
import type { FrameStyle } from "constants/layerConfigs";

type ExportOptions = {
  data: ResponseRoads | null | undefined;
  canvas: HTMLCanvasElement | null;
  frameMat?: HTMLDivElement | null;
  cityLabel: HTMLDivElement | null;
  locationPin?: LocationPin | null;
  transform: CanvasCoords;
  visibleLayers: LayerList;
  city: CityData | null;
  frameStyle?: FrameStyle;
  frameOrientation: string;
  layerColors: Record<string, string>;
  themeColors: Themes["colors"];
};

export type MapSVG = {
  blob: Blob;
  filename: string;
};

const PRINT_SCALE = 4;
const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string
) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${xml(fill)}"/>`;

function renderFrame(
  style: FrameStyle,
  width: number,
  height: number,
  padding: number
) {
  const {
    mat,
    paper,
    ink,
    modernInk,
    innerBorder1,
    innerGap,
    innerBorder2,
    vintage
  } = FRAME_CONFIG;
  const frameScale = padding / mat[style];
  const expandedRect = (inset: number, color: string) =>
    rect(-inset, -inset, width + inset * 2, height + inset * 2, color);

  let trim = "";
  switch (style) {
    case "modern":
      trim = expandedRect(innerBorder1 * frameScale, modernInk);
      break;
    case "classic":
      trim =
        expandedRect(
          (innerBorder1 + innerGap + innerBorder2) * frameScale,
          ink
        ) +
        expandedRect((innerGap + innerBorder2) * frameScale, paper) +
        expandedRect(innerBorder2 * frameScale, ink);
      break;
    case "vintage": {
      const { rule } = vintage;
      const band = vintage.band * frameScale;
      const darkLength = vintage.darkLength * frameScale;
      const period = vintage.period * frameScale;
      const inset = rule + band;
      const lightLength = period - darkLength;
      const strip = (
        x: number,
        y: number,
        w: number,
        h: number,
        axis: string
      ) =>
        `<g transform="translate(${x} ${y})">${rect(0, 0, w, h, `url(#vintage-${axis})`)}</g>`;
      trim =
        `<defs>
          <pattern id="vintage-horizontal" patternUnits="userSpaceOnUse" width="${period}" height="${band}">
            ${rect(darkLength, 0, lightLength, band, paper)}
          </pattern>
          <pattern id="vintage-vertical" patternUnits="userSpaceOnUse" width="${band}" height="${period}">
            ${rect(0, darkLength, band, lightLength, paper)}
          </pattern>
        </defs>` +
        expandedRect(inset + rule, ink) +
        strip(-inset, -inset, width + inset * 2, band, "horizontal") +
        strip(-inset, height + rule, width + inset * 2, band, "horizontal") +
        strip(-inset, -rule, band, height + rule * 2, "vertical") +
        strip(width + rule, -rule, band, height + rule * 2, "vertical");
      break;
    }
  }

  return `<g id="frame" data-style="${style}">${expandedRect(padding, paper)}${trim}</g>`;
}

function renderLabel(
  label: HTMLDivElement,
  canvasBounds: DOMRect,
  canvasColor: string
) {
  const { left, top } = canvasBounds;
  const bounds = label.getBoundingClientRect();
  const x = bounds.left - left;
  const y = bounds.top - top;
  const { width, height } = bounds;
  const style = label.dataset.labelStyle ?? "fade";
  const css = getComputedStyle(label);
  const background = css.getPropertyValue("--label-bg").trim() || canvasColor;
  const fade = style === "fade";
  const topBorder = parseFloat(css.borderTopWidth) || 0;
  const rightBorder = parseFloat(css.borderRightWidth) || 0;
  const bottomBorder = parseFloat(css.borderBottomWidth) || 0;
  const leftBorder = parseFloat(css.borderLeftWidth) || 0;
  const borderHeight = Math.max(0, height - topBorder - bottomBorder);
  const borders =
    (topBorder ? rect(x, y, width, topBorder, css.borderTopColor) : "") +
    (rightBorder
      ? rect(
          x + width - rightBorder,
          y + topBorder,
          rightBorder,
          borderHeight,
          css.borderRightColor
        )
      : "") +
    (bottomBorder
      ? rect(
          x,
          y + height - bottomBorder,
          width,
          bottomBorder,
          css.borderBottomColor
        )
      : "") +
    (leftBorder
      ? rect(x, y + topBorder, leftBorder, borderHeight, css.borderLeftColor)
      : "");
  const range = document.createRange();
  const text = [...label.querySelectorAll("h1, p")].flatMap((field) => {
    const node = field.firstChild;
    if (!(node instanceof Text)) return [];
    const css = getComputedStyle(field);

    // Keep the line breaks and alignment from the browser's label layout.
    const lines = new Map<
      number,
      {
        start: number;
        end: number;
        left: number;
        right: number;
        height: number;
      }
    >();
    let offset = 0;
    for (const character of node.data) {
      const end = offset + character.length;
      range.setStart(node, offset);
      range.setEnd(node, end);
      const box = range.getBoundingClientRect();
      if (box.width > 0) {
        const previous = lines.get(box.top);
        if (previous) {
          previous.end = end;
          previous.left = Math.min(previous.left, box.left);
          previous.right = Math.max(previous.right, box.right);
        } else {
          lines.set(box.top, {
            start: offset,
            end,
            left: box.left,
            right: box.right,
            height: box.height
          });
        }
      }
      offset = end;
    }

    return [...lines].map(([lineTop, line]) => {
      const content = node.data
        .slice(line.start, line.end)
        .trim()
        .replace(/[\t\n\r ]+/g, " ");
      const value =
        css.textTransform === "uppercase"
          ? content.toLocaleUpperCase()
          : content;
      const x = (line.left + line.right) / 2 - left;
      const y = lineTop + line.height / 2 - top;
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central"
        fill="${xml(css.color)}" opacity="${xml(css.opacity)}" font-family="${xml(css.fontFamily)}"
        font-size="${xml(css.fontSize)}" font-weight="${xml(css.fontWeight)}"
        letter-spacing="${xml(css.letterSpacing === "normal" ? "0" : css.letterSpacing)}">${xml(value)}</text>`;
    });
  });

  return `<g id="city-label" data-style="${xml(style)}" clip-path="url(#label-clip)">
    <defs>
      <clipPath id="label-clip">${rect(x, y, width, height, "#fff")}</clipPath>
      ${
        fade
          ? `
      <linearGradient id="label-fade" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${xml(background)}" stop-opacity="0"/>
        <stop offset="${PERCENT_45}%" stop-color="${xml(background)}"/>
      </linearGradient>`
          : ""
      }
    </defs>
    ${rect(x, y, width, height, fade ? "url(#label-fade)" : css.backgroundColor)}
    ${borders}
    ${text.join("")}
  </g>`;
}

function renderLocationPin(pin: LocationPin, transform: CanvasCoords) {
  const { x, y } = getPinCanvasPosition(pin.position, transform);
  return `<path id="location-pin" transform="translate(${x} ${y}) scale(${LOCATION_PIN_SIZE_MULTIPLIER})" d="${LOCATION_PIN_PATH}"
    fill="${xml(pin.color)}" fill-rule="evenodd" stroke="${LOCATION_PIN_OUTLINE}"
    stroke-width="${LOCATION_PIN_OUTLINE_WIDTH}" stroke-linejoin="round"/>`;
}

export function createMapSVG({
  data,
  canvas,
  frameMat,
  cityLabel,
  locationPin,
  transform,
  visibleLayers,
  city,
  frameStyle,
  frameOrientation,
  layerColors,
  themeColors
}: ExportOptions) {
  if (!data || !canvas) return;

  const canvasBounds = canvas.getBoundingClientRect();
  const { width, height } = canvasBounds;
  if (!width || !height) return;

  const { scale, x, y } = transform;
  const padding = frameStyle
    ? frameMat
      ? parseFloat(getComputedStyle(frameMat).paddingTop)
      : FRAME_CONFIG.mat[frameStyle]
    : 0;
  const exportWidth = width + 2 * padding;
  const exportHeight = height + 2 * padding;
  const colorFor = (key: keyof typeof themeColors) =>
    layerColors[key] || themeColors[key];
  const activeLayers = LAYERS.filter(
    ({ key, minScale }) => visibleLayers[key] && scale > minScale
  );
  const outlines = new Map(
    activeLayers.map(({ key }) => [key, [] as string[]])
  );
  const waterFill: string[] = [];

  forEachMapPath(data, (layer, points, closed) => {
    const paths = outlines.get(layer);
    const fillWater = layer === "water" && visibleLayers.water && closed;
    if (!paths && !fillWater) return;

    const path =
      points
        .map(
          ([px, py], index) =>
            `${index === 0 ? "M" : "L"}${(px * scale + x).toFixed(2)},${(py * scale + y).toFixed(2)}`
        )
        .join("") + (closed ? "Z" : "");
    paths?.push(path);
    if (fillWater) waterFill.push(path);
  });

  const water = waterFill.length
    ? `<path id="layer-water-fill" fill="${xml(colorFor("water"))}" d="${waterFill.join("")}"/>`
    : "";
  const layers = activeLayers.map(({ key, weight }) => {
    const paths = outlines.get(key);
    if (!paths?.length) return "";
    return `<path id="layer-${key}" fill="none" stroke="${xml(colorFor(key))}"
      stroke-width="${Math.max(weight, 0.25 * scale)}" stroke-linecap="round"
      stroke-linejoin="round" d="${paths.join("")}"/>`;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg"
    viewBox="${-padding} ${-padding} ${exportWidth} ${exportHeight}"
    width="${Math.round(exportWidth * PRINT_SCALE)}" height="${Math.round(exportHeight * PRINT_SCALE)}">
    <defs><clipPath id="canvas-clip">${rect(0, 0, width, height, "#fff")}</clipPath></defs>
    ${frameStyle ? renderFrame(frameStyle, width, height, padding) : ""}
    <g id="map" clip-path="url(#canvas-clip)">
      ${rect(0, 0, width, height, colorFor("canvas"))}
      ${water}
      ${layers.join("")}
      ${locationPin ? renderLocationPin(locationPin, transform) : ""}
      ${frameStyle && cityLabel ? renderLabel(cityLabel, canvasBounds, colorFor("canvas")) : ""}
    </g>
  </svg>`;

  const name = city?.display_name?.split(",")[0] || city?.name || "map";
  const suffix = frameStyle ? `-framed-${frameOrientation}` : "";
  return {
    blob: new Blob([svg], { type: "image/svg+xml" }),
    filename: `city-frame-${name.toLowerCase().replace(/[<>:"/\\|?*]/g, "-")}${suffix}.svg`
  };
}

export function exportToSVG({ blob, filename }: MapSVG) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
