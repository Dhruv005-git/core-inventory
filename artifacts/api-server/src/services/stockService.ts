import { db, stockTable, stockMovesTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

export async function updateStock(
  productId: number,
  locationId: number,
  deltaOrAbsolute: number,
  mode: "delta" | "absolute" = "delta"
): Promise<void> {
  const [existing] = await db
    .select()
    .from(stockTable)
    .where(and(eq(stockTable.productId, productId), eq(stockTable.locationId, locationId)));

  if (mode === "absolute") {
    if (existing) {
      await db.update(stockTable)
        .set({ quantity: deltaOrAbsolute.toString() })
        .where(eq(stockTable.id, existing.id));
    } else {
      await db.insert(stockTable).values({ productId, locationId, quantity: deltaOrAbsolute.toString() });
    }
  } else {
    if (existing) {
      const newQty = parseFloat(existing.quantity) + deltaOrAbsolute;
      await db.update(stockTable)
        .set({ quantity: newQty.toString() })
        .where(eq(stockTable.id, existing.id));
    } else {
      await db.insert(stockTable).values({ productId, locationId, quantity: deltaOrAbsolute.toString() });
    }
  }
}

export async function getStockQty(productId: number, locationId: number): Promise<number> {
  const [existing] = await db
    .select()
    .from(stockTable)
    .where(and(eq(stockTable.productId, productId), eq(stockTable.locationId, locationId)));
  return existing ? parseFloat(existing.quantity) : 0;
}

export async function createStockMove(params: {
  productId: number;
  fromLocationId?: number | null;
  toLocationId?: number | null;
  quantity: number;
  operationType: "receipt" | "delivery" | "transfer" | "adjustment";
  referenceId?: number;
  reference?: string;
}): Promise<void> {
  await db.insert(stockMovesTable).values({
    productId: params.productId,
    fromLocationId: params.fromLocationId ?? null,
    toLocationId: params.toLocationId ?? null,
    quantity: params.quantity.toString(),
    operationType: params.operationType,
    referenceId: params.referenceId ?? null,
    reference: params.reference ?? null,
  });
}
