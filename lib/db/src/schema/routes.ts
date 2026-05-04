import { pgTable, serial, text, real, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const collectionRoutesTable = pgTable("collection_routes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  zone: text("zone").notNull(),
  binIds: text("bin_ids").notNull().default("[]"),
  estimatedDistanceKm: real("estimated_distance_km").notNull().default(0),
  estimatedDurationMinutes: integer("estimated_duration_minutes").notNull().default(0),
  totalBins: integer("total_bins").notNull().default(0),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCollectionRouteSchema = createInsertSchema(collectionRoutesTable).omit({ id: true, createdAt: true });
export type InsertCollectionRoute = z.infer<typeof insertCollectionRouteSchema>;
export type CollectionRoute = typeof collectionRoutesTable.$inferSelect;
