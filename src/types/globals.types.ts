import type { LayerDef, LayerList } from "./label.types";
import type { Dispatch, ReactNode, SetStateAction } from "react";

export interface CityData {
  display_name: string;
  type: string;
  lat: string;
  lon: string;
  osmId: number;
  osmType: "node" | "way" | "relation";
  boundingbox: string[];
  name?: string;
  country?: string;
}

export interface OverpassMirrorHealth {
  id: string;
  name: string;
  latencyMs: number | null;
  checkedAt: number | null;
  httpStatus: number | null;
  cooldownMs: number;
  recentFailures: number;
}

export interface ResponseRoadsMember {
  geometry: { lat: number; lon: number }[] | null;
  type: string;
  role: string;
  ref: number | null;
}

export interface ResponseRoads {
  roads: {
    type: string;
    coordinates: number[][];
    isClosed: boolean;
  }[];
  bounds: {
    minLat: number;
    maxLat: number;
    minLon: number;
    maxLon: number;
  };
}

export interface ResponseRoadsData {
  elements: {
    type: string;
    id: number | null;
    tags: { [key: string]: string };
    geometry: { lat: number; lon: number }[] | null;
    members?: ResponseRoadsMember[];
    bounds?: {
      minLat: number;
      maxLat: number;
      minLon: number;
      maxLon: number;
    };
  }[];
}

export type DrawScene = {
  drawScene: () => void;
  drawSceneFull: () => void;
  redrawNow: () => void;
};

export interface GeoCoordinates {
  lat: number;
  lon: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface LocationPin {
  position: Position;
  color: string;
}

export interface CanvasCoords {
  x: number;
  y: number;
  scale: number;
}

export interface Themes {
  id: string;
  name: string;
  colors: {
    water: string;
    landmarks: string;
    express: string;
    arterial: string;
    local: string;
    service: string;
    nature: string;
    pedestrian: string;
    transportation: string;
    miscellaneous: string;
    canvas: string;
  };
}

export type LayerGroup = { label: string; layers: LayerDef[] };

export type LayerAccordionProps = {
  label: string;
  checked: boolean;
  mixed: boolean;
  color?: string;
  swatchBackground?: string;
  onVisibilityChange: (visible: boolean) => void;
  onColorChange: (color: string) => void;
  children: ReactNode;
};

export type LayerControlsProps = {
  visibleLayers: LayerList;
  layerColors: Record<string, string>;
  setVisibleLayers: Dispatch<SetStateAction<LayerList>>;
  setLayerColors: Dispatch<SetStateAction<Record<string, string>>>;
  themeColors: Record<string, string>;
  themeSwatchBackground: string;
};
