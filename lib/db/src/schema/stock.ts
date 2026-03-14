import { pgTable, serial, integer, numeric, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";
import { locationsTable } from "./locations";

export const stockTable = pgTable("stock", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => productsTable.id).notNull(),
  locationId: integer("location_id").references(() => locationsTable.id).notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).default("0").notNull(),
}, (t) => [
  unique().on(t.productId, t.locationId),
]);

export const insertStockSchema = createInsertSchema(stockTable).omit({ id: true });
export type InsertStock = z.infer<typeof insertStockSchema>;
export type Stock = typeof stockTable.$inferSelect;
