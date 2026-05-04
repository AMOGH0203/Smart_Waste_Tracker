import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { collectionRoutesTable, binsTable } from "@workspace/db";
import { eq, inArray, desc, gte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/routes", async (_req, res) => {
  const routes = await db.select().from(collectionRoutesTable).orderBy(desc(collectionRoutesTable.createdAt));
  const result = await Promise.all(routes.map(async (route) => {
    const binIds: number[] = JSON.parse(route.binIds);
    const bins = binIds.length ? await db.select().from(binsTable).where(inArray(binsTable.id, binIds)) : [];
    return formatRoute(route, bins);
  }));
  res.json(result);
});

router.post("/routes/optimize", async (_req, res) => {
  const criticalAndWarningBins = await db
    .select()
    .from(binsTable)
    .where(gte(binsTable.level, 70));

  const zones = [...new Set(criticalAndWarningBins.map((b) => b.zone))];

  const createdRoutes = await Promise.all(zones.map(async (zone, i) => {
    const zoneBins = criticalAndWarningBins.filter((b) => b.zone === zone);
    const binIds = zoneBins.map((b) => b.id);
    const distanceKm = Math.round((zoneBins.length * 1.2 + Math.random() * 2) * 10) / 10;
    const durationMinutes = Math.round(zoneBins.length * 8 + 10);

    const [route] = await db.insert(collectionRoutesTable).values({
      name: `Route ${String.fromCharCode(65 + i)} — ${zone}`,
      zone,
      binIds: JSON.stringify(binIds),
      estimatedDistanceKm: distanceKm,
      estimatedDurationMinutes: durationMinutes,
      totalBins: zoneBins.length,
      status: "pending",
    }).returning();

    return formatRoute(route, zoneBins);
  }));

  res.json(createdRoutes);
});

function formatRoute(route: typeof collectionRoutesTable.$inferSelect, bins: typeof binsTable.$inferSelect[]) {
  const binIds: number[] = JSON.parse(route.binIds);
  return {
    id: route.id,
    name: route.name,
    zone: route.zone,
    binIds,
    bins: bins.map((b) => ({ ...b, lastUpdated: b.lastUpdated.toISOString() })),
    estimatedDistanceKm: route.estimatedDistanceKm,
    estimatedDurationMinutes: route.estimatedDurationMinutes,
    totalBins: route.totalBins,
    status: route.status,
    createdAt: route.createdAt.toISOString(),
  };
}

export default router;
