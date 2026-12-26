import type { RoadsQueryTarget } from "../types/roads.types.ts";

/**
 * Builds an Overpass API query to fetch roads, waterways, and landmarks for a given target.
 * @param target RoadsQueryTarget - The target object containing osm_id, osm_type, and bounding box.
 * @returns The Overpass API query string.
 */
export function buildRoadsQuery(target: RoadsQueryTarget): string {
  let scope: string;
  let areaDeclaration = "";

  if (target.osm_type === "relation" || target.osm_type === "way") {
    scope = "area.searchArea";
    areaDeclaration =
      target.osm_type === "relation"
        ? `area(${target.osm_id + 3600000000})->.searchArea;`
        : `way(id:${target.osm_id});map_to_area->.searchArea;`;
  } else {
    // Some results (e.g. certain Scottish cities) come back as a `node`
    // with no derivable area — fall back to a bounding box instead.
    if (!target.boundingbox) {
      throw new Error(
        "boundingbox is required when no area can be derived from osm_id/osm_type"
      );
    }

    const [minLat, maxLat, minLon, maxLon] = target.boundingbox;
    scope = `${minLat},${minLon},${maxLat},${maxLon}`;
  }

  return `
    [timeout:60][out:json];
    ${areaDeclaration}
    (
        ${highways(scope)}
        ${waterways(scope)}
        ${landmarks(scope)}
    );
    out geom qt;
  `;
}

// Helpers

const highways = (scope: string) => `
      way["highway"](${scope});
      way["junction"="roundabout"](${scope});
      way["railway"~"^(rail|subway|tram|light_rail|monorail|narrow_gauge|preserved|miniature)$"](${scope});
  `;

const landmarks = (scope: string) => `
      way["amenity"~"^(university|place_of_worship|townhall|town_hall|museum|hospital|library|theatre|cinema|arts_centre|funeral_hall|gym|information)$"](${scope});
      way["leisure"~"^(stadium|sports_centre|sports_center|amusement_park|zoo|park)$"](${scope});
      way["historic"~"^(castle|monument|archaeological_site)$"](${scope});
      way["tourism"~"^(attraction|artwork|museum)$"](${scope});
      way["building"~"^(university|cathedral|chapel|church|mosque|synagogue|temple|stadium|hospital|train_station|civic|government|museum|theatre)$"](${scope});
      relation["amenity"~"^(university|place_of_worship|townhall|town_hall|museum|hospital|library|theatre|cinema|arts_centre|funeral_hall|gym|information)$"](${scope});
      relation["leisure"~"^(stadium|sports_centre|sports_center|amusement_park|zoo|park)$"](${scope});
      relation["historic"~"^(castle|monument|archaeological_site)$"](${scope});
      relation["tourism"~"^(attraction|artwork|museum)$"](${scope});
  `;

const waterways = (scope: string) => `
      way["natural"~"^(water|bay|strait)$"](${scope});
      way["waterway"~"^(river|canal|stream|drain|ditch)$"](${scope});
      way["waterway"="riverbank"](${scope});
      way["landuse"~"^(reservoir|basin)$"](${scope});
      relation["natural"="water"](${scope});
      relation["type"="multipolygon"]["natural"="water"](${scope});
      relation["waterway"="riverbank"](${scope});
      relation["type"="multipolygon"]["waterway"="riverbank"](${scope});
  `;
