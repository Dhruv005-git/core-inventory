import { pgTable, text, serial, timestamp, integer, jsonb, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { locationsTable } from "./locations";

export const receiptsTable = pgTable("receipts", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  supplier: text("supplier").notNull(),
  destinationLocationId: integer("destination_location_id").references(() => locationsTable.id).notNull(),
  status: text("status", { enum: ["draft", "waiting", "ready", "done", "cancelled"] }).default("draft").notNull(),
  items: jsonb("items").notNull().$type<Array<{ productId: number; quantity: number }>>(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const deliveriesTable = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  customer: text("customer").notNull(),
  sourceLocationId: integer("source_location_id").references(() => locationsTable.id).notNull(),
  status: text("status", { enum: ["draft", "waiting", "ready", "done", "cancelled"] }).default("draft").notNull(),
  items: jsonb("items").notNull().$type<Array<{ productId: number; quantity: number }>>(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transfersTable = pgTable("transfers", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  fromLocationId: integer("from_location_id").references(() => locationsTable.id).notNull(),
  toLocationId: integer("to_location_id").references(() => locationsTable.id).notNull(),
  status: text("status", { enum: ["draft", "waiting", "ready", "done", "cancelled"] }).default("draft").notNull(),
  items: jsonb("items").notNull().$type<Array<{ productId: number; quantity: number }>>(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adjustmentsTable = pgTable("adjustments", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  productId: integer("product_id").notNull(),
  locationId: integer("location_id").references(() => locationsTable.id).notNull(),
  previousQuantity: numeric("previous_quantity", { precision: 12, scale: 2 }).notNull(),
  newQuantity: numeric("new_quantity", { precision: 12, scale: 2 }).notNull(),
  difference: numeric("difference", { precision: 12, scale: 2 }).notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertReceiptSchema = createInsertSchema(receiptsTable).omit({ id: true, createdAt: true });
export const insertDeliverySchema = createInsertSchema(deliveriesTable).omit({ id: true, createdAt: true });
export const insertTransferSchema = createInsertSchema(transfersTable).omit({ id: true, createdAt: true });
export const insertAdjustmentSchema = createInsertSchema(adjustmentsTable).omit({ id: true, createdAt: true });

export type Receipt = typeof receiptsTable.$inferSelect;
export type Delivery = typeof deliveriesTable.$inferSelect;
export type Transfer = typeof transfersTable.$inferSelect;
export type Adjustment = typeof adjustmentsTable.$inferSelect;
