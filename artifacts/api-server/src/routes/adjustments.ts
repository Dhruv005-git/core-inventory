import { Router } from "express";
import { db, adjustmentsTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";
import { getStockQty, updateStock, createStockMove } from "../services/stockService.js";

const router = Router();
router.use(authMiddleware);

async function enrichAdjustment(adj: any) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, adj.productId));
  const [loc] = await db.select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable).where(eq(locationsTable.id, adj.locationId));
  return {
    ...adj,
    previousQuantity: parseFloat(adj.previousQuantity),
    newQuantity: parseFloat(adj.newQuantity),
    difference: parseFloat(adj.difference),
    productName: product?.name || "",
    sku: product?.sku || "",
    locationName: loc?.name || "",
  };
}

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;

    const adjustments = await db.select().from(adjustmentsTable).orderBy(desc(adjustmentsTable.createdAt)).limit(limit).offset(offset);
    const [{ count: total }] = await db.select({ count: count() }).from(adjustmentsTable);

    const enriched = await Promise.all(adjustments.map(enrichAdjustment));
    res.json({ data: enriched, total: Number(total), page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { productId, locationId, newQuantity, reason } = req.body;
    if (productId === undefined || locationId === undefined || newQuantity === undefined) {
      res.status(400).json({ message: "productId, locationId, newQuantity are required" });
      return;
    }
    const previousQuantity = await getStockQty(productId, locationId);
    const difference = newQuantity - previousQuantity;

    await updateStock(productId, locationId, newQuantity, "absolute");

    const reference = `ADJ-${String(Date.now()).slice(-6)}-${Math.floor(Math.random() * 100)}`;
    const [adjustment] = await db.insert(adjustmentsTable).values({
      reference,
      productId,
      locationId,
      previousQuantity: previousQuantity.toString(),
      newQuantity: newQuantity.toString(),
      difference: difference.toString(),
      reason: reason || null,
    }).returning();

    await createStockMove({
      productId,
      fromLocationId: difference < 0 ? locationId : null,
      toLocationId: difference >= 0 ? locationId : null,
      quantity: Math.abs(difference),
      operationType: "adjustment",
      referenceId: adjustment.id,
      reference,
    });

    res.status(201).json(await enrichAdjustment(adjustment));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  const [adj] = await db.select().from(adjustmentsTable).where(eq(adjustmentsTable.id, parseInt(req.params.id)));
  if (!adj) { res.status(404).json({ message: "Adjustment not found" }); return; }
  res.json(await enrichAdjustment(adj));
});

export default router;
