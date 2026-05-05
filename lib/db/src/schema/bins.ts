import { pgTable, serial, text, real, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const binsTable = pgTable("bins", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  zone: text("zone").notNull(),
  address: text("address").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  level: real("level").notNull().default(0),
  capacity: integer("capacity").notNull().default(240),
  status: text("status").notNull().default("ok"),
  batteryLevel: real("battery_level").notNull().default(100),
  sensorId: text("sensor_id").notNull(),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const insertBinSchema = createInsertSchema(binsTable).omit({ id: true, lastUpdated: true });
export type InsertBin = z.infer<typeof insertBinSchema>;
export type Bin = typeof binsTable.$inferSelect;

export const binReadingsTable = pgTable("bin_readings", {
  id: serial("id").primaryKey(),
  binId: integer("bin_id").notNull().references(() => binsTable.id),
  level: real("level").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertBinReadingSchema = createInsertSchema(binReadingsTable).omit({ id: true, recordedAt: true });
export type InsertBinReading = z.infer<typeof insertBinReadingSchema>;
export type BinReading = typeof binReadingsTable.$inferSelect;

export const binCollectionsTable = pgTable("bin_collections", {
  id: serial("id").primaryKey(),
  binId: integer("bin_id").notNull().references(() => binsTable.id),
  binName: text("bin_name").notNull(),
  zone: text("zone").notNull(),
  levelAtCollection: real("level_at_collection").notNull(),
  collectedAt: timestamp("collected_at").notNull().defaultNow(),
});

export type BinCollection = typeof binCollectionsTable.$inferSelect;
