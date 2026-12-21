import { FRAME_CONFIG, LAYERS } from "constants/layerConfigs";
import { PERCENT_45 } from "constants/staticConstants";

import { forEachMapPath } from "./mapGeometry";

import type {
  CanvasCoords,
  CityData,
  ResponseRoads,
  Themes
} from "../types/globals.types";
import type { LayerList } from "../types/label.types";
import type { FrameStyle } from "constants/layerConfigs";

type ExportOptions = {
  data: ResponseRoads | null | undefined;
  canvas: HTMLCanvasElement | null;
  cityLabel: HTMLDivElement | null;
  transform: CanvasCoords;
  visibleLayers: LayerList;
  city: CityData | null;
  frameStyle?: FrameStyle;
  frameOrientation: string;
  layerColors: Record<string, string>;
  themeColors: Themes["colors"];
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

function renderFrame(style: FrameStyle, width: number, height: number) {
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
  const padding = mat[style];
  const expandedRect = (inset: number, color: string) =>
    rect(-inset, -inset, width + inset * 2, height + inset * 2, color);

  let trim = "";
  switch (style) {
    case "modern":
      trim = expandedRect(innerBorder1, modernInk);
      break;
    case "classic":
      trim =
        expandedRect(innerBorder1 + innerGap + innerBorder2, ink) +
        expandedRect(innerGap + innerBorder2, paper) +
        expandedRect(innerBorder2, ink);
      break;
    case "vintage": {
      const { rule, band, darkLength, period } = vintage;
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
  const background =
    getComputedStyle(label).getPropertyValue("--label-bg").trim() ||
    canvasColor;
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

  return `<g id="city-label">
    <defs>
      <linearGradient id="label-fade" x2="0%" y2="100%">
        <stop offset="0%" stop-color="${xml(background)}" stop-opacity="0"/>
        <stop offset="${PERCENT_45}%" stop-color="${xml(background)}"/>
      </linearGradient>
    </defs>
    ${rect(bounds.left - left, bounds.top - top, bounds.width, bounds.height, "url(#label-fade)")}
    ${text.join("")}
  </g>`;
}

export function exportToSVG({
  data,
  canvas,
  cityLabel,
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
  const padding = frameStyle ? FRAME_CONFIG.mat[frameStyle] : 0;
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
    ${frameStyle ? renderFrame(frameStyle, width, height) : ""}
    <g id="map" clip-path="url(#canvas-clip)">
      ${rect(0, 0, width, height, colorFor("canvas"))}
      ${water}
      ${layers.join("")}
      ${frameStyle && cityLabel ? renderLabel(cityLabel, canvasBounds, colorFor("canvas")) : ""}
    </g>
  </svg>`;

  const name = city?.display_name?.split(",")[0] || city?.name || "map";
  const suffix = frameStyle ? `-framed-${frameOrientation}` : "";
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `city-frame-${name.toLowerCase().replace(/[<>:"/\\|?*]/g, "-")}${suffix}.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
