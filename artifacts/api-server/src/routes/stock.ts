import { Router } from "express";
import { db, stockTable, productsTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, count, sql } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 50));
    const offset = (page - 1) * limit;
    const productId = req.query.productId ? parseInt(req.query.productId as string) : undefined;
    const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
    const warehouseId = req.query.warehouseId ? parseInt(req.query.warehouseId as string) : undefined;
    const lowStock = req.query.lowStock === "true";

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
    if (productId) filtered = filtered.filter(r => r.productId === productId);
    if (locationId) filtered = filtered.filter(r => r.locationId === locationId);
    if (warehouseId) filtered = filtered.filter(r => r.warehouseId === warehouseId);
    if (lowStock) filtered = filtered.filter(r => parseFloat(r.quantity) <= (r.lowStockThreshold || 10));

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    const data = paginated.map(r => ({
      ...r,
      quantity: parseFloat(r.quantity),
      isLowStock: parseFloat(r.quantity) <= (r.lowStockThreshold || 10),
    }));

    res.json({ data, total, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
