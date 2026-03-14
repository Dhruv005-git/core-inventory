import { db, receiptsTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import { updateStock, createStockMove } from "./stockService.js";
import type { ReceiptInput, OperationQuery } from "../models/operation.model.js";

async function enrichReceipt(receipt: typeof receiptsTable.$inferSelect) {
  const [loc] = await db
    .select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable)
    .where(eq(locationsTable.id, receipt.destinationLocationId));

  const enrichedItems = await Promise.all(
    (receipt.items ?? []).map(async (item) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name ?? "", sku: product?.sku ?? "", unitOfMeasure: product?.unitOfMeasure ?? "" };
    })
  );

  return { ...receipt, destinationLocationName: loc?.name ?? "", items: enrichedItems };
}

function generateRef() {
  return `REC-${Date.now().toString().slice(-8)}`;
}

export async function listReceipts(query: OperationQuery) {
  const { page, limit, status } = query;
  const offset = (page - 1) * limit;
  const where = status ? eq(receiptsTable.status, status) : undefined;

  const [rows, [{ count: total }]] = await Promise.all([
    db.select().from(receiptsTable).where(where).orderBy(desc(receiptsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: count() }).from(receiptsTable).where(where),
  ]);

  const data = await Promise.all(rows.map(enrichReceipt));
  return { data, total: Number(total), page, limit };
}

export async function getReceiptById(id: number) {
  const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, id));
  if (!receipt) throw AppError.notFound("Receipt");
  return enrichReceipt(receipt);
}

export async function createReceipt(input: ReceiptInput) {
  const [receipt] = await db
    .insert(receiptsTable)
    .values({
      reference: generateRef(),
      supplier: input.supplier,
      destinationLocationId: input.destinationLocationId,
      items: input.items,
      notes: input.notes ?? null,
      status: input.status,
    })
    .returning();
  return enrichReceipt(receipt);
}

export async function updateReceipt(id: number, input: ReceiptInput) {
  const [existing] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, id));
  if (!existing) throw AppError.notFound("Receipt");
  if (existing.status === "done") throw AppError.badRequest("Cannot edit a validated receipt");

  const [receipt] = await db
    .update(receiptsTable)
    .set({
      supplier: input.supplier,
      destinationLocationId: input.destinationLocationId,
      items: input.items,
      notes: input.notes ?? null,
      status: input.status,
    })
    .where(eq(receiptsTable.id, id))
    .returning();
  return enrichReceipt(receipt);
}

export async function validateReceipt(id: number) {
  const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, id));
  if (!receipt) throw AppError.notFound("Receipt");
  if (receipt.status === "done") throw AppError.badRequest("Receipt is already validated");
  if (receipt.status === "cancelled") throw AppError.badRequest("Cannot validate a cancelled receipt");

  for (const item of receipt.items) {
    await updateStock(item.productId, receipt.destinationLocationId, item.quantity, "delta");
    await createStockMove({
      productId: item.productId,
      toLocationId: receipt.destinationLocationId,
      quantity: item.quantity,
      operationType: "receipt",
      referenceId: receipt.id,
      reference: receipt.reference,
    });
  }

  const [updated] = await db.update(receiptsTable).set({ status: "done" }).where(eq(receiptsTable.id, id)).returning();
  return enrichReceipt(updated);
}
