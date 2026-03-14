import { Router } from "express";
import { db, receiptsTable, productsTable, locationsTable, warehousesTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";
import { updateStock, createStockMove } from "../services/stockService.js";

const router = Router();
router.use(authMiddleware);

let receiptCounter = 1;

async function enrichReceipt(receipt: any) {
  const [loc] = await db
    .select({ id: locationsTable.id, name: locationsTable.name, warehouseId: locationsTable.warehouseId })
    .from(locationsTable)
    .where(eq(locationsTable.id, receipt.destinationLocationId));
  const enrichedItems = await Promise.all(
    (receipt.items || []).map(async (item: any) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name, sku: product?.sku, unitOfMeasure: product?.unitOfMeasure };
    })
  );
  return {
    ...receipt,
    destinationLocationName: loc?.name || "",
    items: enrichedItems,
  };
}

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    let q = db.select().from(receiptsTable).orderBy(desc(receiptsTable.createdAt));
    let cq = db.select({ count: count() }).from(receiptsTable);

    const receipts = status
      ? await q.where(eq(receiptsTable.status, status as any)).limit(limit).offset(offset)
      : await q.limit(limit).offset(offset);

    const [{ count: total }] = status
      ? await cq.where(eq(receiptsTable.status, status as any))
      : await cq;

    const enriched = await Promise.all(receipts.map(enrichReceipt));
    res.json({ data: enriched, total: Number(total), page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { supplier, destinationLocationId, items, notes, status } = req.body;
    if (!supplier || !destinationLocationId || !items?.length) {
      res.status(400).json({ message: "supplier, destinationLocationId, items are required" });
      return;
    }
    const reference = `REC-${String(Date.now()).slice(-6)}-${receiptCounter++}`;
    const [receipt] = await db.insert(receiptsTable).values({
      reference, supplier, destinationLocationId, items, notes: notes || null,
      status: status || "draft",
    }).returning();
    res.status(201).json(await enrichReceipt(receipt));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, parseInt(req.params.id)));
  if (!receipt) { res.status(404).json({ message: "Receipt not found" }); return; }
  res.json(await enrichReceipt(receipt));
});

router.put("/:id", async (req, res) => {
  try {
    const { supplier, destinationLocationId, items, notes, status } = req.body;
    const [receipt] = await db.update(receiptsTable).set({
      supplier, destinationLocationId, items, notes: notes || null, status: status || "draft",
    }).where(eq(receiptsTable.id, parseInt(req.params.id))).returning();
    if (!receipt) { res.status(404).json({ message: "Receipt not found" }); return; }
    res.json(await enrichReceipt(receipt));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [receipt] = await db.select().from(receiptsTable).where(eq(receiptsTable.id, id));
    if (!receipt) { res.status(404).json({ message: "Receipt not found" }); return; }
    if (receipt.status === "done") { res.status(400).json({ message: "Already validated" }); return; }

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
    res.json(await enrichReceipt(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
