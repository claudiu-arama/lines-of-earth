# Lines of Earth

Search for a city and generate a stylized, printable map of its road network — pulled live from OpenStreetMap, rendered to a canvas, and exportable as SVG.

## Tech stack

- **[React 19](https://react.dev/)** — UI, function components + hooks only
- **[Vite](https://vite.dev/)** (with `@vitejs/plugin-react-swc`) — dev server and build
- **[TypeScript](https://www.typescriptlang.org/)** — migration in progress, see below
- **[TanStack Query](https://tanstack.com/query)** — fetching/caching for city search and road data
- **Sass (CSS Modules)** — component-scoped styles (`*.module.scss`)
- **Canvas 2D API** — the map itself is drawn to an HTML canvas, not SVG/DOM
- **[OpenStreetMap Nominatim](https://nominatim.org/)** — city search / geocoding
- **[Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API)** — road/geometry data, queried against a rotating list of public mirrors for resilience
- **ESLint 9 (flat config) + Prettier** — linting and formatting, see [Tooling](#tooling)
- **pnpm** — package manager (see [Getting started](#getting-started))

## Architecture

```
src/
  components/   React components + their co-located *.module.scss files
  hooks/
    data/       Data-fetching hooks (Overpass roads, precalculated paths)
    ui/         Presentation/interaction hooks (canvas draw loop, camera, resize)
    helpers/    Small reusable hooks (e.g. useClickOutside)
  helpers/      Pure functions: geometry/math, SVG export, API response shaping
  constants/    Static config: API endpoints, layer/color presets, misc constants
  assets/       Static images (fallback/placeholder backgrounds)
```

**Data flow, roughly:**

1. `QueryForm` submits a city search to `/api/cities/search`.
2. City search and road requests go through the local API. The server calls Nominatim and Overpass and uses Redis to cache city searches and track Overpass mirror health.
3. `formatCityHelper` reshapes the raw Overpass response; `usePrecalculatePaths` converts geometry into drawable `Path2D` objects.
4. `useDrawLogic` renders those paths onto `<canvas>` inside `MapViewport`, styled per the active layer/color preset (`constants/layerConfigs`).
5. `exportToSVG` can re-render the same processed data as a standalone SVG file for export/printing.

Path aliases are configured (see [Tooling](#tooling)) so imports read from the project root rather than relative depth — e.g. `import { MAP_PRESETS } from "constants/layerConfigs"` instead of `../../constants/layerConfigs`.

## TypeScript migration (in progress)

The project is being incrementally migrated from `.js`/`.jsx` to `.ts`/`.tsx`. All tooling is already in place — `tsconfig.json`, path aliases, ESLint, and Vite all understand TypeScript today — so files can be converted one at a time without breaking anything in between.

- **Converted:** most of `src/helpers/` (`mathHelpers.ts`, `utilities.ts`, `osmProxy.ts`, etc.)
- **Not yet converted:** all of `src/components/`, all of `src/hooks/`, and a few remaining files in `src/helpers/` and `src/constants/`

If you're converting a file, rename `.jsx` → `.tsx` (or `.js` → `.ts` for non-JSX files), then run `pnpm run typecheck` to see what needs annotating. Small, incremental PRs are preferred over large batch conversions.

## Getting started

**1. Use the right Node version.** This repo pins its version in `.nvmrc`. With [`fnm`](https://github.com/Schniz/fnm) (recommended, cross-platform including Windows) or [`nvm`](https://github.com/nvm-sh/nvm):

```bash
fnm use   # or: nvm use
```

**2. Install dependencies.** This project uses **pnpm**, not npm/yarn — installing with a different package manager will create a conflicting lockfile.

```bash
pnpm install
```

This also installs the project's git hooks automatically (see [Pre-commit hook](#pre-commit-hook)).

**3. Run the dev server:**

```bash
pnpm run dev
```

Then open the printed `localhost` URL.

## Running the backend (server + Redis)

The browser sends city and road requests to the proxy server (`server/`) through same-origin `/api` routes. In development, Vite forwards those requests to `http://127.0.0.1:3000`. A deployed frontend needs its hosting service to forward `/api/*` to the backend under the same origin.

The server depends on **Redis** (used for Overpass mirror health-tracking and latency-based routing), so it isn't enough to just run the server on its own — Redis needs to be reachable too.

### Option A — Docker Compose (recommended)

This starts both the server and Redis. Compose supplies the Redis image and configures `REDIS_URL=redis://redis:6379` inside the server container. Host ports 3000 and 6379 bind to loopback for local development.

Check the CLI, Compose plugin, and running engine:

```bash
docker --version
docker compose version
docker info
```

On Ubuntu, either [Docker Desktop](https://docs.docker.com/desktop/setup/install/linux/ubuntu/) or [Docker Engine with the Compose plugin](https://docs.docker.com/engine/install/ubuntu/) works. If Docker Desktop is installed and stopped, launch it from the desktop or run `systemctl --user start docker-desktop`.

From the repo root, start the containers and wait for both health checks:

```bash
docker compose up -d --build --wait
```

The first run downloads Redis and builds the API image. Your local `server/` folder is mounted into the API container for development.

**Verify it's up:**

```bash
docker compose ps
docker compose exec redis redis-cli ping
curl -fsS http://127.0.0.1:3000/health
```

Redis should respond `PONG` and the API should respond `OK`. Then run `pnpm run dev` from the repo root and open the URL Vite prints. Type at least three characters of a city name. Suggestions are requested after a 500 ms pause.

The proxy uses Redis to cache city suggestions and enforce a one-second request interval. `NOMINATIM_URL` can point the server at a different Nominatim instance. Consult the provider about use of autocomplete for your deployment. [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)

**View logs** (useful if something looks wrong):

```bash
docker compose logs -f server
```

In Docker Desktop, open **Containers**, expand the Compose project, select **server**, and open **Logs**. Retry the city lookup and look for `[overpass] Mirror request failed`. The entry shows the mirror, elapsed time, HTTP status, response content type, and failure reason. In browser DevTools, the `/api/roads` response shows the proxy's error code.

The proxy tries Private.coffee, VK Maps, and any configured worldwide providers first. For city bounds within the configured European or North American coverage, it can also fall back to the corresponding Dresel endpoint. The coverage checks use conservative rectangles within each extract, so some cities near the edges use the worldwide providers. [Dresel endpoint coverage](https://ovp.dresel.systems/en/faq.html#data)

To add worldwide providers, set `OVERPASS_EXTRA_API_URLS` on the server to a comma-separated list of complete interpreter URLs. For example, NextGIS supplies a worldwide endpoint of the form `https://overpass.nextgis.com/YOUR_API_KEY/api/interpreter`. With Compose, set the variable in the environment where you run `docker compose up -d server` so the server container picks it up. [Public Overpass API instances](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances)

**Stop everything:**

```bash
docker compose down
```

### Option B — Run the server directly on your machine

Only needed if you specifically want to run the server outside Docker. You still need Redis reachable somewhere — the simplest way is to start just the Redis container from the same Compose file and run the server yourself:

```bash
docker compose up -d redis
cd server
pnpm install                 # first time only
pnpm dev
```

The server reads `REDIS_URL` from the environment, falling back to `redis://localhost:6379` if unset — which matches the port Docker Compose exposes, so no extra configuration is needed.

For a fully native setup on Ubuntu, use `redis-server --version` and `redis-cli --version` to check for a local install. Install Redis and its CLI using `sudo apt update` and `sudo apt install redis-server redis-tools`, then run `sudo systemctl enable --now redis-server` and verify with `redis-cli ping`. Use one Redis instance on port 6379.

### What's available once it's running

| Endpoint                                                                                               | Purpose                                                                                                   |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `GET /health`                                                                                          | Liveness check                                                                                            |
| `GET /api/cities/search?q=<query>`                                                                     | Geocode a free-text query into city matches                                                               |
| `GET /api/roads?osm_id=<id>&osm_type=<node\|way\|relation>&bounding_box=<minLat,maxLat,minLon,maxLon>` | Fetch road/landmark/waterway geometry for a city (`bounding_box` only required when `osm_type` is `node`) |

### Troubleshooting

- **Port already in use (3000 or 6379):** something else on your machine is bound to that port — stop it, or check `docker compose ps` for a stale container from a previous run.
- **`/api/roads` returns `502 OVERPASS_UNAVAILABLE`:** the public Overpass mirrors the server proxies to are shared, free infrastructure and occasionally rate-limit or slow down under load — this isn't necessarily a bug. Wait a bit and retry; `/api/cities/search` failing the same way is a stronger signal something's actually broken, since Nominatim is a separate, generally more available service.
- **Changes to server code aren't reflected:** confirm you're running via `docker compose up` (which mounts `server/` live) rather than a stale built image — `docker compose up --build` forces a rebuild if needed.

## Scripts

| Script               | What it does                                                           |
| -------------------- | ---------------------------------------------------------------------- |
| `pnpm run dev`       | Start the Vite dev server                                              |
| `pnpm run build`     | Type-unaware production build (Vite/esbuild)                           |
| `pnpm run preview`   | Preview the production build locally                                   |
| `pnpm run lint`      | Run ESLint across the project                                          |
| `pnpm run typecheck` | Run `tsc --build` — the real type-checking pass, separate from `build` |

## Tooling

- **Path aliases** — `assets/*`, `components/*`, `constants/*`, `helpers/*`, `hooks/*` all resolve to their respective folders under `src/`, in both TypeScript (`tsconfig.json`) and Vite (`vite-tsconfig-paths`).
- **Import sorting** — imports are auto-sorted/grouped on save (external packages → aliased local imports → parent-relative `../` imports → same-folder `./` imports → `.scss` imports), via `eslint-plugin-simple-import-sort`.
- **Unused imports** — automatically stripped on save via `eslint-plugin-unused-imports`.
- **Formatting** — Prettier owns all formatting; ESLint's own stylistic rules are disabled via `eslint-config-prettier` to avoid the two fighting each other.

### Pre-commit hook

A Husky + `lint-staged` pre-commit hook runs automatically on `git commit` (installed for you via `pnpm install`): it Prettier-formats staged files and runs ESLint on staged JS/TS files, blocking the commit on lint **errors** (warnings are still allowed through).

### Recommended VS Code extensions

This repo recommends two extensions (`.vscode/extensions.json`) needed for format-on-save and lint-fix-on-save (configured in `.vscode/settings.json`) to actually work:

- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) (`dbaeumer.vscode-eslint`)
- [Prettier - Code formatter](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) (`esbenp.prettier-vscode`)

**To install:** open this folder in VS Code — a notification will prompt _"This workspace has extension recommendations"_ with an **Install All** button. If you miss it, open the Extensions panel (`⇧⌘X` / `Ctrl+Shift+X`), type `@recommended`, and install both from there.

Alternatively, from a terminal with the `code` CLI available:

```bash
code --install-extension dbaeumer.vscode-eslint --install-extension esbenp.prettier-vscode
```
