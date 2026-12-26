import { Router } from "express";

import { getOverpassHealth } from "../providers/spatial-queries/health.ts";

import citiesRoutes from "./cities.routes.ts";
import roadsRoutes from "./roads.routes.ts";

const router = Router();

router.use("/cities", citiesRoutes);
router.use("/roads", roadsRoutes);
router.get("/overpass/health", async (_req, res) => {
  res.set("Cache-Control", "no-store").json(await getOverpassHealth());
});

export default router;
