import { db, stockTable, productsTable, locationsTable, warehousesTable, stockMovesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import type { StockQuery, MoveQuery } from "../models/operation.model.js";

export async function getStockOverview(query: StockQuery) {
  const { page, limit, productId, locationId, warehouseId, lowStock } = query;
  const offset = (page - 1) * limit;

  const rows = await db
    .select({
      id: stockTable.id,
      productId: stockTable.productId,
      productName: productsTable.name,
      sku: productsTable.sku,
      category: productsTable.category,
      unitOfMeasure: productsTable.unitOfMeasure,
      locationId: stockTable.locationId,
      locationName: locationsTable.name,
      warehouseId: locationsTable.warehouseId,
      warehouseName: warehousesTable.name,
      quantity: stockTable.quantity,
      lowStockThreshold: productsTable.lowStockThreshold,
    })
    .from(stockTable)
    .leftJoin(productsTable, eq(stockTable.productId, productsTable.id))
    .leftJoin(locationsTable, eq(stockTable.locationId, locationsTable.id))
    .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id))
    .orderBy(productsTable.name);

  let filtered = rows;
  if (productId) filtered = filtered.filter((r) => r.productId === productId);
  if (locationId) filtered = filtered.filter((r) => r.locationId === locationId);
  if (warehouseId) filtered = filtered.filter((r) => r.warehouseId === warehouseId);
  if (lowStock) filtered = filtered.filter((r) => parseFloat(r.quantity) <= (r.lowStockThreshold ?? 10));

  const total = filtered.length;
  const data = filtered.slice(offset, offset + limit).map((r) => ({
    ...r,
    quantity: parseFloat(r.quantity),
    isLowStock: parseFloat(r.quantity) <= (r.lowStockThreshold ?? 10),
  }));

  return { data, total, page, limit };
}

export async function getMoveHistory(query: MoveQuery) {
  const { page, limit, productId, operationType } = query;
  const offset = (page - 1) * limit;

  const allMoves = await db
    .select({
      id: stockMovesTable.id,
      productId: stockMovesTable.productId,
      productName: productsTable.name,
      sku: productsTable.sku,
      fromLocationId: stockMovesTable.fromLocationId,
      toLocationId: stockMovesTable.toLocationId,
      quantity: stockMovesTable.quantity,
      operationType: stockMovesTable.operationType,
      referenceId: stockMovesTable.referenceId,
      reference: stockMovesTable.reference,
      createdAt: stockMovesTable.createdAt,
    })
    .from(stockMovesTable)
    .leftJoin(productsTable, eq(stockMovesTable.productId, productsTable.id))
    .orderBy(desc(stockMovesTable.createdAt));

  let filtered = allMoves;
  if (productId) filtered = filtered.filter((m) => m.productId === productId);
  if (operationType) filtered = filtered.filter((m) => m.operationType === operationType);

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limit);

  const data = await Promise.all(
    paginated.map(async (move) => {
      let fromLocationName: string | null = null;
      let toLocationName: string | null = null;
      if (move.fromLocationId) {
        const [loc] = await db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, move.fromLocationId));
        fromLocationName = loc?.name ?? null;
      }
      if (move.toLocationId) {
        const [loc] = await db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, move.toLocationId));
        toLocationName = loc?.name ?? null;
      }
      return { ...move, quantity: parseFloat(move.quantity), fromLocationName, toLocationName };
    })
  );

  return { data, total, page, limit };
}
