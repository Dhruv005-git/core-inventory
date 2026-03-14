import { db, adjustmentsTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import { getStockQty, updateStock, createStockMove } from "./stockService.js";
import type { AdjustmentInput, OperationQuery } from "../models/operation.model.js";

async function enrichAdjustment(adj: typeof adjustmentsTable.$inferSelect) {
  const [product, loc] = await Promise.all([
    db.select().from(productsTable).where(eq(productsTable.id, adj.productId)),
    db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, adj.locationId)),
  ]);
  return {
    ...adj,
    previousQuantity: parseFloat(adj.previousQuantity),
    newQuantity: parseFloat(adj.newQuantity),
    difference: parseFloat(adj.difference),
    productName: product[0]?.name ?? "",
    sku: product[0]?.sku ?? "",
    locationName: loc[0]?.name ?? "",
  };
}

function generateRef() {
  return `ADJ-${Date.now().toString().slice(-8)}`;
}

export async function listAdjustments(query: Pick<OperationQuery, "page" | "limit">) {
  const { page, limit } = query;
  const offset = (page - 1) * limit;

  const [rows, [{ count: total }]] = await Promise.all([
    db.select().from(adjustmentsTable).orderBy(desc(adjustmentsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: count() }).from(adjustmentsTable),
  ]);

  const data = await Promise.all(rows.map(enrichAdjustment));
  return { data, total: Number(total), page, limit };
}

export async function getAdjustmentById(id: number) {
  const [adj] = await db.select().from(adjustmentsTable).where(eq(adjustmentsTable.id, id));
  if (!adj) throw AppError.notFound("Adjustment");
  return enrichAdjustment(adj);
}

export async function createAdjustment(input: AdjustmentInput) {
  const previousQuantity = await getStockQty(input.productId, input.locationId);
  const difference = input.newQuantity - previousQuantity;

  await updateStock(input.productId, input.locationId, input.newQuantity, "absolute");

  const reference = generateRef();
  const [adjustment] = await db
    .insert(adjustmentsTable)
    .values({
      reference,
      productId: input.productId,
      locationId: input.locationId,
      previousQuantity: previousQuantity.toString(),
      newQuantity: input.newQuantity.toString(),
      difference: difference.toString(),
      reason: input.reason ?? null,
    })
    .returning();

  await createStockMove({
    productId: input.productId,
    fromLocationId: difference < 0 ? input.locationId : null,
    toLocationId: difference >= 0 ? input.locationId : null,
    quantity: Math.abs(difference),
    operationType: "adjustment",
    referenceId: adjustment.id,
    reference,
  });

  return enrichAdjustment(adjustment);
}
