import { db } from "@workspace/db";
import { binsTable, binReadingsTable, alertsTable, binCollectionsTable } from "@workspace/db";
import { eq, gte, and } from "drizzle-orm";
import { sseManager } from "./sse";
import { logger } from "./logger";

const OVERFLOW_THRESHOLD_MS = 10 * 60 * 1000;
const DEDUP_WINDOW_MS = 10 * 60 * 1000;
const ZONE_CRITICAL_THRESHOLD = 3;
const ZONE_CRITICAL_DEDUP_MS = 15 * 60 * 1000;

const zoneCriticalLastEmit = new Map<string, number>();

function computeStatus(level: number): "ok" | "warning" | "critical" {
  if (level >= 90) return "critical";
  if (level >= 70) return "warning";
  return "ok";
}

async function overflowWatchdog(bins: (typeof binsTable.$inferSelect)[]) {
  const now = Date.now();

  const stuckBins = bins.filter(
    (b) => b.level >= 99 && now - new Date(b.lastUpdated).getTime() >= OVERFLOW_THRESHOLD_MS
  );
  if (stuckBins.length === 0) return;

  const dedupCutoff = new Date(now - DEDUP_WINDOW_MS);
  const recentAlerts = await db
    .select()
    .from(alertsTable)
    .where(and(gte(alertsTable.createdAt, dedupCutoff)));

  const recentBinIds = new Set(
    recentAlerts
      .filter((a) => a.type === "overflow_stuck")
      .map((a) => a.binId)
  );

  for (const bin of stuckBins) {
    if (recentBinIds.has(bin.id)) continue;

    const minutesOverflow = Math.round(
      (now - new Date(bin.lastUpdated).getTime()) / 60_000
    );
    const message = `${bin.name} has been at full capacity for ${minutesOverflow} min — overflow risk, no collection detected`;

    const [alert] = await db
      .insert(alertsTable)
      .values({
        binId: bin.id,
        binName: bin.name,
        binZone: bin.zone,
        type: "overflow_stuck",
        severity: "critical",
        message,
        acknowledged: false,
      })
      .returning();

    sseManager.broadcast({
      type: "alert-created",
      data: { ...alert, createdAt: alert.createdAt.toISOString() },
    });

    logger.warn(
      { binId: bin.id, minutesOverflow },
      "Overflow watchdog: bin stuck at capacity"
    );
  }

  const byZone = new Map<string, (typeof binsTable.$inferSelect)[]>();
  for (const bin of stuckBins) {
    const existing = byZone.get(bin.zone) ?? [];
    existing.push(bin);
    byZone.set(bin.zone, existing);
  }

  for (const [zone, zoneBins] of byZone.entries()) {
    if (zoneBins.length < ZONE_CRITICAL_THRESHOLD) continue;

    const lastEmit = zoneCriticalLastEmit.get(zone) ?? 0;
    if (now - lastEmit < ZONE_CRITICAL_DEDUP_MS) continue;

    zoneCriticalLastEmit.set(zone, now);

    sseManager.broadcast({
      type: "zone-critical",
      data: {
        zone,
        stuckCount: zoneBins.length,
        bins: zoneBins.map((b) => ({ id: b.id, name: b.name, address: b.address })),
        triggeredAt: new Date(now).toISOString(),
      },
    });

    logger.warn(
      { zone, stuckCount: zoneBins.length },
      "Zone critical: auto-optimization suggested"
    );
  }
}

async function tick() {
  try {
    const bins = await db.select().from(binsTable);
    if (bins.length === 0) return;

    await overflowWatchdog(bins);

    const count = Math.min(bins.length, 3 + Math.floor(Math.random() * 3));
    const shuffled = [...bins].sort(() => Math.random() - 0.5).slice(0, count);

    const hour = new Date().getHours();
    const collectionWindowOpen = hour >= 7 && hour < 17;

    for (const bin of shuffled) {
      if (bin.level >= 99 && collectionWindowOpen && Math.random() < 0.25) {
        const levelAtCollection = bin.level;
        const [reset] = await db
          .update(binsTable)
          .set({ level: 0, status: "ok", lastUpdated: new Date() })
          .where(eq(binsTable.id, bin.id))
          .returning();
        await db.insert(binReadingsTable).values({ binId: bin.id, level: 0 });
        await db.insert(binCollectionsTable).values({
          binId: bin.id,
          binName: bin.name,
          zone: bin.zone,
          levelAtCollection,
        });
        const formatted = { ...reset, lastUpdated: reset.lastUpdated.toISOString() };
        sseManager.broadcast({ type: "bin-update", data: formatted });
        logger.info({ binId: bin.id, levelAtCollection }, "IoT auto-collection: bin emptied by truck");
        continue;
      }

      if (bin.level >= 100) continue;

      const delta = 2 + Math.random() * 6;
      const newLevel = Math.min(100, Math.round((bin.level + delta) * 10) / 10);
      const prevStatus = bin.status;
      const newStatus = computeStatus(newLevel);

      const [updated] = await db
        .update(binsTable)
        .set({ level: newLevel, status: newStatus, lastUpdated: new Date() })
        .where(eq(binsTable.id, bin.id))
        .returning();

      await db.insert(binReadingsTable).values({ binId: bin.id, level: newLevel });

      const formattedBin = { ...updated, lastUpdated: updated.lastUpdated.toISOString() };
      sseManager.broadcast({ type: "bin-update", data: formattedBin });

      if (newStatus !== prevStatus && newStatus !== "ok") {
        const alertType = newStatus === "critical" ? "full" : "overflow_risk";
        const severity = newStatus === "critical" ? "critical" : "warning";
        const message =
          newStatus === "critical"
            ? `${bin.name} has reached ${newLevel.toFixed(0)}% capacity — immediate collection required`
            : `${bin.name} at ${newLevel.toFixed(0)}% — approaching capacity`;

        const [alert] = await db
          .insert(alertsTable)
          .values({
            binId: bin.id,
            binName: bin.name,
            binZone: bin.zone,
            type: alertType,
            severity,
            message,
            acknowledged: false,
          })
          .returning();

        sseManager.broadcast({
          type: "alert-created",
          data: { ...alert, createdAt: alert.createdAt.toISOString() },
        });

        logger.info({ binId: bin.id, newStatus }, "Alert generated by simulator");
      }
    }

    logger.info(
      { updated: shuffled.length, clients: sseManager.clientCount },
      "IoT simulator tick"
    );
  } catch (err) {
    logger.error({ err }, "Simulator tick failed");
  }
}

const INTERVAL_MS = 30_000;
const SCHEDULER_INTERVAL_MS = 60_000;

const sentNotifications = new Set<string>();

function todayKey(type: string) {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${type}`;
}

async function schedulerTick() {
  try {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();

    if (h === 7 && m === 0) {
      const key = todayKey("window-open");
      if (!sentNotifications.has(key)) {
        sentNotifications.add(key);
        const bins = await db.select().from(binsTable);
        const critical = bins.filter((b) => b.status === "critical");
        const warning = bins.filter((b) => b.status === "warning");
        sseManager.broadcast({
          type: "window-open",
          data: {
            time: now.toISOString(),
            criticalCount: critical.length,
            warningCount: warning.length,
            criticalBins: critical.map((b) => ({ id: b.id, name: b.name, zone: b.zone, level: b.level })),
          },
        });
        logger.info({ critical: critical.length, warning: warning.length }, "Scheduled: window-open notification sent");
      }
    }

    if (h === 16 && m === 45) {
      const key = todayKey("window-closing");
      if (!sentNotifications.has(key)) {
        sentNotifications.add(key);
        const bins = await db.select().from(binsTable);
        const pending = bins.filter((b) => b.status !== "ok");
        sseManager.broadcast({
          type: "window-closing",
          data: {
            time: now.toISOString(),
            minutesRemaining: 15,
            pendingCount: pending.length,
            pendingBins: pending.map((b) => ({ id: b.id, name: b.name, zone: b.zone, level: b.level, status: b.status })),
          },
        });
        logger.info({ pending: pending.length }, "Scheduled: window-closing notification sent");
      }
    }
  } catch (err) {
    logger.error({ err }, "Scheduler tick failed");
  }
}

export function startSimulator() {
  logger.info({ intervalMs: INTERVAL_MS }, "IoT simulator started");
  setInterval(tick, INTERVAL_MS);
  setInterval(schedulerTick, SCHEDULER_INTERVAL_MS);
  schedulerTick();
}
