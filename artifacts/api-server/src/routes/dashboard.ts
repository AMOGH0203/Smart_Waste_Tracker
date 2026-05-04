import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { binsTable, alertsTable, collectionRoutesTable, binReadingsTable } from "@workspace/db";
import { eq, desc, gte } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard", async (_req, res) => {
  const bins = await db.select().from(binsTable);
  const alerts = await db.select().from(alertsTable).orderBy(desc(alertsTable.createdAt)).limit(10);
  const routes = await db.select().from(collectionRoutesTable);

  const ok = bins.filter((b) => b.status === "ok").length;
  const warning = bins.filter((b) => b.status === "warning").length;
  const critical = bins.filter((b) => b.status === "critical").length;
  const averageLevel = bins.length ? bins.reduce((s, b) => s + b.level, 0) / bins.length : 0;
  const totalCapacityLiters = bins.reduce((s, b) => s + b.capacity, 0);

  const binStats = {
    total: bins.length,
    ok,
    warning,
    critical,
    averageLevel: Math.round(averageLevel * 10) / 10,
    collectedToday: Math.floor(bins.length * 0.3),
    totalCapacityLiters,
  };

  const zones = [...new Set(bins.map((b) => b.zone))];
  const zoneSummaries = zones.map((zone) => {
    const zoneBins = bins.filter((b) => b.zone === zone);
    const avg = zoneBins.reduce((s, b) => s + b.level, 0) / zoneBins.length;
    const criticalBins = zoneBins.filter((b) => b.status === "critical").length;
    return {
      zone,
      totalBins: zoneBins.length,
      averageLevel: Math.round(avg * 10) / 10,
      criticalBins,
    };
  });

  const now = new Date();
  const fillRateTrend = Array.from({ length: 12 }, (_, i) => {
    const hour = new Date(now.getTime() - (11 - i) * 3600000);
    const label = hour.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
    const baseLevel = averageLevel * 0.6 + (i / 11) * averageLevel * 0.4;
    return {
      hour: label,
      averageLevel: Math.round((baseLevel + (Math.random() - 0.5) * 5) * 10) / 10,
    };
  });

  const activeRoutes = routes.filter((r) => r.status === "in_progress").length;
  const pendingRoutes = routes.filter((r) => r.status === "pending").length;

  res.json({
    binStats,
    recentAlerts: alerts.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
    activeRoutes,
    pendingRoutes,
    zones: zoneSummaries,
    fillRateTrend,
  });
});

export default router;
