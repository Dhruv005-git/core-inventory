import { Router } from "express";
import { db, productsTable, stockTable, stockMovesTable, receiptsTable, deliveriesTable, transfersTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, count, sql, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const [{ count: totalProducts }] = await db.select({ count: count() }).from(productsTable);

    const allStock = await db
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
      .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id));

    const lowStockItems = allStock.filter(s => parseFloat(s.quantity) <= (s.lowStockThreshold || 10));
    const lowStockProducts = lowStockItems.slice(0, 10).map(s => ({
      ...s,
      quantity: parseFloat(s.quantity),
      isLowStock: true,
    }));

    const [{ count: pendingReceipts }] = await db.select({ count: count() }).from(receiptsTable)
      .where(sql`status NOT IN ('done', 'cancelled')`);
    const [{ count: pendingDeliveries }] = await db.select({ count: count() }).from(deliveriesTable)
      .where(sql`status NOT IN ('done', 'cancelled')`);
    const [{ count: internalTransfers }] = await db.select({ count: count() }).from(transfersTable)
      .where(sql`status NOT IN ('done', 'cancelled')`);

    const recentMovesRaw = await db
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
      .limit(10);

    const recentMoves = recentMovesRaw.map(m => ({
      ...m,
      quantity: parseFloat(m.quantity),
      fromLocationName: null,
      toLocationName: null,
    }));

    res.json({
      totalProducts: Number(totalProducts),
      lowStockItems: lowStockItems.length,
      pendingReceipts: Number(pendingReceipts),
      pendingDeliveries: Number(pendingDeliveries),
      internalTransfers: Number(internalTransfers),
      recentMoves,
      lowStockProducts,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
