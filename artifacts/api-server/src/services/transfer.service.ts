import { db, transfersTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import { updateStock, createStockMove } from "./stockService.js";
import type { TransferInput, OperationQuery } from "../models/operation.model.js";

async function enrichTransfer(transfer: typeof transfersTable.$inferSelect) {
  const [fromLoc, toLoc] = await Promise.all([
    db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, transfer.fromLocationId)),
    db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, transfer.toLocationId)),
  ]);

  const enrichedItems = await Promise.all(
    (transfer.items ?? []).map(async (item) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name ?? "", sku: product?.sku ?? "", unitOfMeasure: product?.unitOfMeasure ?? "" };
    })
  );

  return {
    ...transfer,
    fromLocationName: fromLoc[0]?.name ?? "",
    toLocationName: toLoc[0]?.name ?? "",
    items: enrichedItems,
  };
}

function generateRef() {
  return `TRF-${Date.now().toString().slice(-8)}`;
}

export async function listTransfers(query: OperationQuery) {
  const { page, limit, status } = query;
  const offset = (page - 1) * limit;
  const where = status ? eq(transfersTable.status, status) : undefined;

  const [rows, [{ count: total }]] = await Promise.all([
    db.select().from(transfersTable).where(where).orderBy(desc(transfersTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: count() }).from(transfersTable).where(where),
  ]);

  const data = await Promise.all(rows.map(enrichTransfer));
  return { data, total: Number(total), page, limit };
}

export async function getTransferById(id: number) {
  const [transfer] = await db.select().from(transfersTable).where(eq(transfersTable.id, id));
  if (!transfer) throw AppError.notFound("Transfer");
  return enrichTransfer(transfer);
}

export async function createTransfer(input: TransferInput) {
  const [transfer] = await db
    .insert(transfersTable)
    .values({
      reference: generateRef(),
      fromLocationId: input.fromLocationId,
      toLocationId: input.toLocationId,
      items: input.items,
      notes: input.notes ?? null,
      status: input.status,
    })
    .returning();
  return enrichTransfer(transfer);
}

export async function validateTransfer(id: number) {
  const [transfer] = await db.select().from(transfersTable).where(eq(transfersTable.id, id));
  if (!transfer) throw AppError.notFound("Transfer");
  if (transfer.status === "done") throw AppError.badRequest("Transfer is already validated");
  if (transfer.status === "cancelled") throw AppError.badRequest("Cannot validate a cancelled transfer");

  for (const item of transfer.items) {
    await updateStock(item.productId, transfer.fromLocationId, -item.quantity, "delta");
    await updateStock(item.productId, transfer.toLocationId, item.quantity, "delta");
    await createStockMove({
      productId: item.productId,
      fromLocationId: transfer.fromLocationId,
      toLocationId: transfer.toLocationId,
      quantity: item.quantity,
      operationType: "transfer",
      referenceId: transfer.id,
      reference: transfer.reference,
    });
  }

  const [updated] = await db.update(transfersTable).set({ status: "done" }).where(eq(transfersTable.id, id)).returning();
  return enrichTransfer(updated);
}
