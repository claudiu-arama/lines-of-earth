import type { LayerDef } from "../types/label.types";

export const LAYER_GROUP_LABELS: Record<string, string> = {
  lines: "All Roads"
};

//unified layers
export const LAYERS = [
  {
    key: "express",
    label: "Express",
    group: "lines",
    weight: 2.0,
    minScale: 0,
    types: ["motorway", "motorway_link", "trunk", "trunk_link"]
  },
  {
    key: "arterial",
    label: "Arterial",
    group: "lines",
    weight: 1.8,
    minScale: 0,
    types: ["primary", "primary_link", "secondary", "secondary_link"]
  },
  {
    key: "local",
    label: "Local",
    group: "lines",
    weight: 1.0,
    minScale: 0,
    types: [
      "tertiary",
      "tertiary_link",
      "residential",
      "unclassified",
      "living_street",
      "road"
    ]
  },
  {
    key: "service",
    label: "Service",
    group: "lines",
    weight: 0.8,
    minScale: 0,
    types: ["service", "alley", "services", "driveway", "passing_place"]
  },
  {
    key: "pedestrian",
    label: "Pedestrian",
    group: "lines",
    weight: 0.8,
    minScale: 0,
    types: ["footway", "pedestrian", "corridor", "platform", "sidewalk"]
  },
  {
    key: "nature",
    label: "Nature",
    group: "lines",
    weight: 0.8,
    minScale: 0,
    types: ["path", "steps", "cycleway", "track", "bridleway", "staircase"]
  },
  {
    key: "transportation",
    label: "Transportation",
    group: "lines",
    weight: 1.0,
    minScale: 0,
    types: [
      "rail",
      "railway",
      "subway",
      "tram",
      "light_rail",
      "monorail",
      "narrow_gauge",
      "funicular",
      "miniature",
      "preserved",
      "disused",
      "abandoned"
    ]
  },
  {
    key: "landmarks",
    label: "Landmarks",
    weight: 1.2,
    minScale: 0.0007,
    types: [
      "university",
      "place_of_worship",
      "townhall",
      "stadium",
      "castle",
      "museum",
      "amenity",
      "building",
      "hospital",
      "library",
      "theatre",
      "sports_centre",
      "archaeological_site",
      "monument",
      "cinema",
      "attraction",
      "park",
      "artwork",
      "funeral_hall",
      "garden",
      "fountain",
      "social_centre",
      "hotel",
      "arts_centre",
      "gym",
      "information",
      "community_centre",
      "railway_station",
      "train_station",
      "government"
    ]
  },
  {
    key: "water",
    label: "Water",
    weight: 1.5,
    minScale: 0.0002,
    defaultVisible: false,
    fillClosed: true,
    types: [
      "water",
      "bay",
      "strait",
      "river",
      "canal",
      "stream",
      "drain",
      "ditch",
      "reservoir",
      "basin",
      "riverbank",
      "pond",
      "moat",
      "lake",
      "dock",
      "wastewater",
      "marina",
      "harbour",
      "aqueduct",
      "swimming_area"
    ]
  },
  {
    key: "miscellaneous",
    label: "Miscellaneous",
    group: "lines",
    weight: 0.5,
    minScale: 0.0012,
    types: []
  }
] as const satisfies readonly LayerDef[];
export const THEMES = [
  {
    id: "clean-white",
    name: "Clean White",
    colors: {
      water: "#91c9d1",
      landmarks: "#c85142",
      express: "#233a41",
      arterial: "#426466",
      local: "#627e7b",
      service: "#7d9690",
      nature: "#567b43",
      pedestrian: "#8ca295",
      transportation: "#426381",
      miscellaneous: "#a3b0a4",
      canvas: "#fffaf2"
    }
  },
  {
    id: "blueprint",
    name: "Blueprint",
    colors: {
      water: "#62a9c5",
      landmarks: "#f7a875",
      express: "#fff5dc",
      arterial: "#b6ece7",
      local: "#83c9ce",
      service: "#6eacba",
      nature: "#9bd4a8",
      pedestrian: "#76b3b0",
      transportation: "#c7d7fa",
      miscellaneous: "#5d94a4",
      canvas: "#22566b"
    }
  },
  {
    id: "ink-on-paper",
    name: "Ink on Paper",
    colors: {
      water: "#92b9cc",
      landmarks: "#b6453e",
      express: "#282b3c",
      arterial: "#4f4b69",
      local: "#71647d",
      service: "#8a7b87",
      nature: "#527247",
      pedestrian: "#8e8477",
      transportation: "#4f687c",
      miscellaneous: "#a59891",
      canvas: "#f6ead9"
    }
  },
  {
    id: "warm-ivory",
    name: "Warm Ivory",
    colors: {
      water: "#78b9be",
      landmarks: "#b54d29",
      express: "#633418",
      arterial: "#8f4e27",
      local: "#a5673e",
      service: "#b98352",
      nature: "#668048",
      pedestrian: "#b49259",
      transportation: "#764637",
      miscellaneous: "#c39d77",
      canvas: "#fbe8be"
    }
  },
  {
    id: "graphite",
    name: "Graphite",
    colors: {
      water: "#6fa6ab",
      landmarks: "#f49672",
      express: "#f8e8d1",
      arterial: "#ddc1ab",
      local: "#b49a86",
      service: "#9d8476",
      nature: "#a7b877",
      pedestrian: "#9f896d",
      transportation: "#d2a99e",
      miscellaneous: "#7b6d64",
      canvas: "#35302d"
    }
  },
  {
    id: "midnight",
    name: "Midnight",
    colors: {
      water: "#4f83b0",
      landmarks: "#ffbd7d",
      express: "#f6edff",
      arterial: "#b7c5ff",
      local: "#96a6d7",
      service: "#7688b3",
      nature: "#7db9a5",
      pedestrian: "#8991bb",
      transportation: "#d1b4e8",
      miscellaneous: "#63739b",
      canvas: "#242d50"
    }
  },
  {
    id: "forest",
    name: "Forest",
    colors: {
      water: "#6caeb7",
      landmarks: "#f5a380",
      express: "#fff4c7",
      arterial: "#c4e79a",
      local: "#97c58c",
      service: "#78aa76",
      nature: "#a3cf79",
      pedestrian: "#87b58b",
      transportation: "#e2ce8b",
      miscellaneous: "#6a9c70",
      canvas: "#21553a"
    }
  },
  {
    id: "sepia",
    name: "Sepia",
    colors: {
      water: "#79a6a4",
      landmarks: "#a84436",
      express: "#532d27",
      arterial: "#803d30",
      local: "#915843",
      service: "#a77254",
      nature: "#687542",
      pedestrian: "#a07d53",
      transportation: "#725249",
      miscellaneous: "#b59275",
      canvas: "#edc69c"
    }
  },
  {
    id: "neon-city",
    name: "Neon City",
    colors: {
      water: "#598daf",
      landmarks: "#8af2d1",
      express: "#ffd983",
      arterial: "#ffafd0",
      local: "#df91c7",
      service: "#b779ae",
      nature: "#8ad7b0",
      pedestrian: "#d294a9",
      transportation: "#b8aff4",
      miscellaneous: "#986488",
      canvas: "#492947"
    }
  },
  {
    id: "dusty-rose",
    name: "Dusty Rose",
    colors: {
      water: "#7eafbc",
      landmarks: "#af472f",
      express: "#6e203d",
      arterial: "#963553",
      local: "#a45268",
      service: "#b36e7c",
      nature: "#65784f",
      pedestrian: "#9c6f7a",
      transportation: "#754661",
      miscellaneous: "#b98a98",
      canvas: "#f2c9cf"
    }
  },
  {
    id: "slate",
    name: "Slate",
    colors: {
      water: "#6baebd",
      landmarks: "#ac582e",
      express: "#204d5e",
      arterial: "#306479",
      local: "#4b7481",
      service: "#5d8592",
      nature: "#537a63",
      pedestrian: "#648992",
      transportation: "#4d6286",
      miscellaneous: "#80a0a9",
      canvas: "#c1e0e7"
    }
  },
  {
    id: "chalk",
    name: "Chalk",
    colors: {
      water: "#8dbbd0",
      landmarks: "#a64673",
      express: "#433166",
      arterial: "#65478d",
      local: "#765fa1",
      service: "#8d77b0",
      nature: "#5b7d68",
      pedestrian: "#8f759e",
      transportation: "#56679a",
      miscellaneous: "#a18ebd",
      canvas: "#ded3f1"
    }
  },
  {
    id: "clean-white-original",
    name: "Clean White (Original)",
    colors: {
      water: "#b8d4e8",
      landmarks: "#e63946",
      express: "#111111",
      arterial: "#222222",
      local: "#333333",
      service: "#555555",
      nature: "#3b3f3c",
      pedestrian: "#666666",
      transportation: "#222222",
      miscellaneous: "#999999",
      canvas: "#ffffff"
    }
  },
  {
    id: "blueprint-original",
    name: "Blueprint (Original)",
    colors: {
      water: "#7eb8d4",
      landmarks: "#ffffff",
      express: "#ffffff",
      arterial: "#cce8f4",
      local: "#a8d4e8",
      service: "#7eb8d4",
      nature: "#a8d4e8",
      pedestrian: "#7eb8d4",
      transportation: "#ffffff",
      miscellaneous: "#5a9ab5",
      canvas: "#1a3a4a"
    }
  },
  {
    id: "ink-on-paper-original",
    name: "Ink on Paper (Original)",
    colors: {
      water: "#a8c8e8",
      landmarks: "#c0392b",
      express: "#0a0a0a",
      arterial: "#1a1a1a",
      local: "#2c2c2c",
      service: "#3d3d3d",
      nature: "#2d5a27",
      pedestrian: "#4a4a4a",
      transportation: "#1a1a1a",
      miscellaneous: "#888888",
      canvas: "#f5f0e8"
    }
  },
  {
    id: "warm-ivory-original",
    name: "Warm Ivory (Original)",
    colors: {
      water: "#9bbfd4",
      landmarks: "#b5451b",
      express: "#1a1008",
      arterial: "#2a1f10",
      local: "#3d3020",
      service: "#5a4a35",
      nature: "#3d6b35",
      pedestrian: "#6b5a45",
      transportation: "#2a1f10",
      miscellaneous: "#8a7a65",
      canvas: "#fdf6e3"
    }
  },
  {
    id: "graphite-original",
    name: "Graphite (Original)",
    colors: {
      water: "#5b8fa8",
      landmarks: "#e8c547",
      express: "#f0f0f0",
      arterial: "#d0d0d0",
      local: "#b0b0b0",
      service: "#909090",
      nature: "#6b9e6b",
      pedestrian: "#808080",
      transportation: "#d0d0d0",
      miscellaneous: "#606060",
      canvas: "#2a2a2a"
    }
  },
  {
    id: "midnight-original",
    name: "Midnight (Original)",
    colors: {
      water: "#2a5f8f",
      landmarks: "#f0a500",
      express: "#e8e8e8",
      arterial: "#c8c8c8",
      local: "#a0a0a0",
      service: "#707070",
      nature: "#2d6e4e",
      pedestrian: "#606060",
      transportation: "#b0b0b0",
      miscellaneous: "#505050",
      canvas: "#0f1923"
    }
  },
  {
    id: "forest-original",
    name: "Forest (Original)",
    colors: {
      water: "#4a8fa8",
      landmarks: "#e8d5a3",
      express: "#f0ece0",
      arterial: "#d8d4c8",
      local: "#b8b4a8",
      service: "#989488",
      nature: "#c8d8a0",
      pedestrian: "#888480",
      transportation: "#c8c4b8",
      miscellaneous: "#787470",
      canvas: "#1e2d1e"
    }
  },
  {
    id: "sepia-original",
    name: "Sepia (Original)",
    colors: {
      water: "#8aacb8",
      landmarks: "#8b3a2a",
      express: "#2a1a0a",
      arterial: "#3a2a1a",
      local: "#5a4a3a",
      service: "#7a6a5a",
      nature: "#5a7a3a",
      pedestrian: "#8a7a6a",
      transportation: "#4a3a2a",
      miscellaneous: "#9a8a7a",
      canvas: "#f0e6d0"
    }
  },
  {
    id: "neon-city-original",
    name: "Neon City (Original)",
    colors: {
      water: "#0a4a6e",
      landmarks: "#ff2d78",
      express: "#00f0c0",
      arterial: "#00c8a0",
      local: "#008a70",
      service: "#006050",
      nature: "#00a060",
      pedestrian: "#005040",
      transportation: "#00d8b0",
      miscellaneous: "#004030",
      canvas: "#0a0a1a"
    }
  },
  {
    id: "dusty-rose-original",
    name: "Dusty Rose (Original)",
    colors: {
      water: "#7aacc0",
      landmarks: "#8b2252",
      express: "#1a0a10",
      arterial: "#2a1a20",
      local: "#4a3a40",
      service: "#6a5a60",
      nature: "#5a6a3a",
      pedestrian: "#7a6a70",
      transportation: "#3a2a30",
      miscellaneous: "#8a7a80",
      canvas: "#f5e8ec"
    }
  },
  {
    id: "slate-original",
    name: "Slate (Original)",
    colors: {
      water: "#4a7a9b",
      landmarks: "#e8a020",
      express: "#e0e8f0",
      arterial: "#c0c8d0",
      local: "#90a0b0",
      service: "#607080",
      nature: "#5a8a6a",
      pedestrian: "#506070",
      transportation: "#a0b0c0",
      miscellaneous: "#405060",
      canvas: "#2a3540"
    }
  },
  {
    id: "chalk-original",
    name: "Chalk (Original)",
    colors: {
      water: "#6a9ab8",
      landmarks: "#d4504a",
      express: "#f8f8f8",
      arterial: "#e0e0e0",
      local: "#c8c8c8",
      service: "#a0a0a0",
      nature: "#88b888",
      pedestrian: "#909090",
      transportation: "#d0d0d0",
      miscellaneous: "#707070",
      canvas: "#1a1a2e"
    }
  }
];
//TODO: remove
export const LAYER_KEYS = [
  "express",
  "arterial",
  "local",
  "service",
  "pedestrian",
  "nature",
  "transportation",
  "landmarks",
  "water",
  "miscellaneous"
];
// This mapping is used to categorize roads into different layers based on their type.
//TODO: remove
export const LAYER_MAPPING = {
  water: [
    "water",
    "bay",
    "strait",
    "river",
    "canal",
    "stream",
    "drain",
    "ditch",
    "reservoir",
    "basin",
    "riverbank",
    "pond",
    "moat",
    "lake",
    "dock",
    "wastewater",
    "marina",
    "harbour",
    "aqueduct",
    "swimming_area"
  ],
  landmarks: [
    "university",
    "place_of_worship",
    "townhall",
    "stadium",
    "castle",
    "museum",
    "amenity",
    "building",
    "hospital",
    "library",
    "theatre",
    "sports_centre",
    "archaeological_site",
    "monument",
    "cinema",
    "attraction",
    "park",
    "artwork",
    "funeral_hall",
    "garden",
    "fountain",
    "social_centre",
    "hotel",
    "arts_centre",
    "gym",
    "information",
    "community_centre",
    "railway_station",
    "train_station",
    "government"
  ],
  express: ["motorway", "motorway_link", "trunk", "trunk_link"],
  arterial: ["primary", "primary_link", "secondary", "secondary_link"],
  local: [
    "tertiary",
    "tertiary_link",
    "residential",
    "unclassified",
    "living_street",
    "road"
  ],
  service: ["service", "alley", "services", "driveway", "passing_place"],
  pedestrian: ["footway", "pedestrian", "corridor", "platform", "sidewalk"],
  nature: ["path", "steps", "cycleway", "track", "bridleway", "staircase"],
  transportation: [
    "rail",
    "railway",
    "subway",
    "tram",
    "light_rail",
    "monorail",
    "narrow_gauge",
    "funicular",
    "miniature",
    "preserved",
    "disused",
    "abandoned"
  ],
  miscellaneous: []
};

export const STYLE_OPTIONS = [
  "modern",
  "minimal",
  "classic",
  "vintage"
] as const;

export type FrameStyle = (typeof STYLE_OPTIONS)[number];

export const CITY_LABEL_STYLES = {
  fade: "Fade",
  "top-rule": "Top rule",
  "square-cartouche": "Square cartouche",
  "right-plaque": "Right plaque",
  "double-rule": "Double rule",
  "split-caption": "Split caption",
  "title-block": "Title block"
} as const;

export type CityLabelStyle = keyof typeof CITY_LABEL_STYLES;

export const LAYER_MAPPING_SETS = Object.fromEntries(
  Object.entries(LAYER_MAPPING).map(([key, arr]) => [key, new Set(arr)])
);

export const FRAME_CONFIG = {
  mat: { modern: 15, minimal: 8, classic: 30, vintage: 30 },
  paper: "#ffffff",
  ink: "#111111",
  modernInk: "#1a1a1a",
  innerBorder1: 5,
  innerGap: 4,
  innerBorder2: 3,
  vintage: { rule: 1, band: 2, darkLength: 41, period: 80 }
};
//use this to remove unwanted roads
export const EXCLUDED_TYPES = new Set(["boat_ride"]);

// helper set to force close "open" bodies of water
export const ENCLOSED_WATER_TYPES = new Set([]);
