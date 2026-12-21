import type { LAYERS } from "constants/layerConfigs";

export type LabelSettings = {
  showCountryName: {
    enabled: boolean;
  };
  tagline: {
    enabled: boolean;
    text: string;
  };
  footnote: {
    enabled: boolean;
    text: string;
  };
};

export type LayerList = {
  [key: string]: boolean;
};

export type LayerDef = {
  key: string;
  label: string;
  group?: string;
  weight: number;
  minScale: number;
  defaultVisible?: boolean;
  fillClosed?: boolean;
  types: readonly string[];
};

export type Theme = {
  id: string;
  name: string;
  background: string;
  colors: Record<(typeof LAYERS)[number]["key"], string>;
};
