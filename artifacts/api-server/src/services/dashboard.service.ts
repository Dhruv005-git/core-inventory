import { db, productsTable, stockTable, stockMovesTable, receiptsTable, deliveriesTable, transfersTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, count, sql, desc } from "drizzle-orm";

export async function getDashboardData() {
  const [
    [{ count: totalProducts }],
    allStock,
    [{ count: pendingReceipts }],
    [{ count: pendingDeliveries }],
    [{ count: internalTransfers }],
    recentMovesRaw,
  ] = await Promise.all([
    db.select({ count: count() }).from(productsTable),

    db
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
      .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id)),

    db.select({ count: count() }).from(receiptsTable).where(sql`status NOT IN ('done', 'cancelled')`),
    db.select({ count: count() }).from(deliveriesTable).where(sql`status NOT IN ('done', 'cancelled')`),
    db.select({ count: count() }).from(transfersTable).where(sql`status NOT IN ('done', 'cancelled')`),

    db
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
      .orderBy(desc(stockMovesTable.createdAt))
      .limit(10),
  ]);

  const lowStockItems = allStock.filter((s) => parseFloat(s.quantity) <= (s.lowStockThreshold ?? 10));
  const lowStockProducts = lowStockItems.slice(0, 10).map((s) => ({
    ...s,
    quantity: parseFloat(s.quantity),
    isLowStock: true,
  }));

  const recentMoves = recentMovesRaw.map((m) => ({
    ...m,
    quantity: parseFloat(m.quantity),
    fromLocationName: null as string | null,
    toLocationName: null as string | null,
  }));

  return {
    totalProducts: Number(totalProducts),
    lowStockItems: lowStockItems.length,
    pendingReceipts: Number(pendingReceipts),
    pendingDeliveries: Number(pendingDeliveries),
    internalTransfers: Number(internalTransfers),
    recentMoves,
    lowStockProducts,
  };
}
