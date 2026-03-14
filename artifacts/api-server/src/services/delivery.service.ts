import { db, deliveriesTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import { updateStock, createStockMove } from "./stockService.js";
import type { DeliveryInput, OperationQuery } from "../models/operation.model.js";

async function enrichDelivery(delivery: typeof deliveriesTable.$inferSelect) {
  const [loc] = await db
    .select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable)
    .where(eq(locationsTable.id, delivery.sourceLocationId));

  const enrichedItems = await Promise.all(
    (delivery.items ?? []).map(async (item) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name ?? "", sku: product?.sku ?? "", unitOfMeasure: product?.unitOfMeasure ?? "" };
    })
  );

  return { ...delivery, sourceLocationName: loc?.name ?? "", items: enrichedItems };
}

function generateRef() {
  return `DEL-${Date.now().toString().slice(-8)}`;
}

export async function listDeliveries(query: OperationQuery) {
  const { page, limit, status } = query;
  const offset = (page - 1) * limit;
  const where = status ? eq(deliveriesTable.status, status) : undefined;

  const [rows, [{ count: total }]] = await Promise.all([
    db.select().from(deliveriesTable).where(where).orderBy(desc(deliveriesTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: count() }).from(deliveriesTable).where(where),
  ]);

  const data = await Promise.all(rows.map(enrichDelivery));
  return { data, total: Number(total), page, limit };
}

export async function getDeliveryById(id: number) {
  const [delivery] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, id));
  if (!delivery) throw AppError.notFound("Delivery");
  return enrichDelivery(delivery);
}

export async function createDelivery(input: DeliveryInput) {
  const [delivery] = await db
    .insert(deliveriesTable)
    .values({
      reference: generateRef(),
      customer: input.customer,
      sourceLocationId: input.sourceLocationId,
      items: input.items,
      notes: input.notes ?? null,
      status: input.status,
    })
    .returning();
  return enrichDelivery(delivery);
}

export async function updateDelivery(id: number, input: DeliveryInput) {
  const [existing] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, id));
  if (!existing) throw AppError.notFound("Delivery");
  if (existing.status === "done") throw AppError.badRequest("Cannot edit a validated delivery");

  const [delivery] = await db
    .update(deliveriesTable)
    .set({
      customer: input.customer,
      sourceLocationId: input.sourceLocationId,
      items: input.items,
      notes: input.notes ?? null,
      status: input.status,
    })
    .where(eq(deliveriesTable.id, id))
    .returning();
  return enrichDelivery(delivery);
}

export async function validateDelivery(id: number) {
  const [delivery] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, id));
  if (!delivery) throw AppError.notFound("Delivery");
  if (delivery.status === "done") throw AppError.badRequest("Delivery is already validated");
  if (delivery.status === "cancelled") throw AppError.badRequest("Cannot validate a cancelled delivery");

  for (const item of delivery.items) {
    await updateStock(item.productId, delivery.sourceLocationId, -item.quantity, "delta");
    await createStockMove({
      productId: item.productId,
      fromLocationId: delivery.sourceLocationId,
      quantity: item.quantity,
      operationType: "delivery",
      referenceId: delivery.id,
      reference: delivery.reference,
    });
  }

  const [updated] = await db.update(deliveriesTable).set({ status: "done" }).where(eq(deliveriesTable.id, id)).returning();
  return enrichDelivery(updated);
}
