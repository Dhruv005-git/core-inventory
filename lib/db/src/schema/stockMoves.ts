import { pgTable, serial, integer, numeric, timestamp, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { productsTable } from "./products";

export const stockMovesTable = pgTable("stock_moves", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => productsTable.id).notNull(),
  fromLocationId: integer("from_location_id"),
  toLocationId: integer("to_location_id"),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  operationType: text("operation_type", { enum: ["receipt", "delivery", "transfer", "adjustment"] }).notNull(),
  referenceId: integer("reference_id"),
  reference: text("reference"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertStockMoveSchema = createInsertSchema(stockMovesTable).omit({ id: true, createdAt: true });
export type InsertStockMove = z.infer<typeof insertStockMoveSchema>;
export type StockMove = typeof stockMovesTable.$inferSelect;
