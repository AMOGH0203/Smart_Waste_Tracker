import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { alertsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { ListAlertsQueryParams, AcknowledgeAlertParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/alerts", async (req, res) => {
  const query = ListAlertsQueryParams.parse(req.query);
  let alerts = await db.select().from(alertsTable).orderBy(desc(alertsTable.createdAt));
  if (query.acknowledged !== undefined) {
    const ack = query.acknowledged === true || query.acknowledged === "true" as unknown;
    alerts = alerts.filter((a) => a.acknowledged === ack);
  }
  res.json(alerts.map(formatAlert));
});

router.post("/alerts/:id/acknowledge", async (req, res) => {
  const { id } = AcknowledgeAlertParams.parse({ id: Number(req.params.id) });
  const [alert] = await db.select().from(alertsTable).where(eq(alertsTable.id, id));
  if (!alert) return res.status(404).json({ error: "Alert not found" });
  const [updated] = await db
    .update(alertsTable)
    .set({ acknowledged: true })
    .where(eq(alertsTable.id, id))
    .returning();
  res.json(formatAlert(updated));
});

function formatAlert(alert: typeof alertsTable.$inferSelect) {
  return {
    ...alert,
    createdAt: alert.createdAt.toISOString(),
  };
}

export default router;
