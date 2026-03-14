import { Router } from "express";
import { db, stockMovesTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 50));
    const offset = (page - 1) * limit;
    const productId = req.query.productId ? parseInt(req.query.productId as string) : undefined;
    const operationType = req.query.operationType as string;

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
    if (productId) filtered = filtered.filter(m => m.productId === productId);
    if (operationType) filtered = filtered.filter(m => m.operationType === operationType);

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    const data = await Promise.all(paginated.map(async (move) => {
      let fromLocationName = null;
      let toLocationName = null;
      if (move.fromLocationId) {
        const [loc] = await db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, move.fromLocationId));
        fromLocationName = loc?.name;
      }
      if (move.toLocationId) {
        const [loc] = await db.select({ name: locationsTable.name }).from(locationsTable).where(eq(locationsTable.id, move.toLocationId));
        toLocationName = loc?.name;
      }
      return {
        ...move,
        quantity: parseFloat(move.quantity),
        fromLocationName,
        toLocationName,
      };
    }));

    res.json({ data, total, page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
