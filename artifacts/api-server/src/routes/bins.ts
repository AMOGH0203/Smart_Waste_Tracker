import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { binsTable, binReadingsTable, binCollectionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  ListBinsQueryParams,
  GetBinParams,
  CollectBinParams,
  GetBinHistoryParams,
} from "@workspace/api-zod";
import { sseManager } from "../lib/sse";

const router: IRouter = Router();

router.get("/bins/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseManager.add(res);
  res.write("event: connected\ndata: {}\n\n");

  const heartbeat = setInterval(() => {
    res.write("event: heartbeat\ndata: {}\n\n");
  }, 15_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    sseManager.remove(res);
  });
});

router.get("/bins", async (req, res) => {
  const query = ListBinsQueryParams.parse(req.query);
  let bins = await db.select().from(binsTable).orderBy(desc(binsTable.lastUpdated));
  if (query.status && query.status !== "all") {
    bins = bins.filter((b) => b.status === query.status);
  }
  if (query.zone) {
    bins = bins.filter((b) => b.zone === query.zone);
  }
  res.json(bins.map(formatBin));
});

router.get("/bins/stats", async (_req, res) => {
  const bins = await db.select().from(binsTable);
  const ok = bins.filter((b) => b.status === "ok").length;
  const warning = bins.filter((b) => b.status === "warning").length;
  const critical = bins.filter((b) => b.status === "critical").length;
  const averageLevel = bins.length ? bins.reduce((s, b) => s + b.level, 0) / bins.length : 0;
  const totalCapacityLiters = bins.reduce((s, b) => s + b.capacity, 0);
  res.json({
    total: bins.length,
    ok,
    warning,
    critical,
    averageLevel: Math.round(averageLevel * 10) / 10,
    collectedToday: Math.floor(bins.length * 0.3),
    totalCapacityLiters,
  });
});

router.get("/bins/:id", async (req, res) => {
  const { id } = GetBinParams.parse({ id: Number(req.params.id) });
  const [bin] = await db.select().from(binsTable).where(eq(binsTable.id, id));
  if (!bin) return res.status(404).json({ error: "Bin not found" });
  res.json(formatBin(bin));
});

router.post("/bins/:id/collect", async (req, res) => {
  const { id } = CollectBinParams.parse({ id: Number(req.params.id) });
  const [bin] = await db.select().from(binsTable).where(eq(binsTable.id, id));
  if (!bin) return res.status(404).json({ error: "Bin not found" });

  await db.insert(binReadingsTable).values({ binId: id, level: bin.level });
  await db.insert(binCollectionsTable).values({
    binId: id,
    binName: bin.name,
    zone: bin.zone,
    levelAtCollection: bin.level,
  });
  const [updated] = await db
    .update(binsTable)
    .set({ level: 0, status: "ok", lastUpdated: new Date() })
    .where(eq(binsTable.id, id))
    .returning();

  const formatted = formatBin(updated);
  sseManager.broadcast({ type: "bin-update", data: formatted });
  res.json(formatted);
});

router.get("/bins/:id/collections", async (req, res) => {
  const { id } = GetBinParams.parse({ id: Number(req.params.id) });
  const collections = await db
    .select()
    .from(binCollectionsTable)
    .where(eq(binCollectionsTable.binId, id))
    .orderBy(desc(binCollectionsTable.collectedAt))
    .limit(50);
  res.json(collections.map((c) => ({
    id: c.id,
    binId: c.binId,
    binName: c.binName,
    zone: c.zone,
    levelAtCollection: c.levelAtCollection,
    collectedAt: c.collectedAt.toISOString(),
  })));
});

router.get("/bins/:id/history", async (req, res) => {
  const { id } = GetBinHistoryParams.parse({ id: Number(req.params.id) });
  const readings = await db
    .select()
    .from(binReadingsTable)
    .where(eq(binReadingsTable.binId, id))
    .orderBy(desc(binReadingsTable.recordedAt))
    .limit(24);
  res.json(readings.map((r) => ({
    id: r.id,
    binId: r.binId,
    level: r.level,
    recordedAt: r.recordedAt.toISOString(),
  })));
});

function formatBin(bin: typeof binsTable.$inferSelect) {
  return {
    ...bin,
    lastUpdated: bin.lastUpdated.toISOString(),
  };
}

export default router;
