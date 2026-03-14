import { Router } from "express";
import { db, transfersTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";
import { updateStock, createStockMove } from "../services/stockService.js";

const router = Router();
router.use(authMiddleware);

async function enrichTransfer(transfer: any) {
  const [fromLoc] = await db.select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable).where(eq(locationsTable.id, transfer.fromLocationId));
  const [toLoc] = await db.select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable).where(eq(locationsTable.id, transfer.toLocationId));
  const enrichedItems = await Promise.all(
    (transfer.items || []).map(async (item: any) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name, sku: product?.sku, unitOfMeasure: product?.unitOfMeasure };
    })
  );
  return {
    ...transfer,
    fromLocationName: fromLoc?.name || "",
    toLocationName: toLoc?.name || "",
    items: enrichedItems,
  };
}

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    const transfers = status
      ? await db.select().from(transfersTable).where(eq(transfersTable.status, status as any)).orderBy(desc(transfersTable.createdAt)).limit(limit).offset(offset)
      : await db.select().from(transfersTable).orderBy(desc(transfersTable.createdAt)).limit(limit).offset(offset);

    const [{ count: total }] = status
      ? await db.select({ count: count() }).from(transfersTable).where(eq(transfersTable.status, status as any))
      : await db.select({ count: count() }).from(transfersTable);

    const enriched = await Promise.all(transfers.map(enrichTransfer));
    res.json({ data: enriched, total: Number(total), page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { fromLocationId, toLocationId, items, notes, status } = req.body;
    if (!fromLocationId || !toLocationId || !items?.length) {
      res.status(400).json({ message: "fromLocationId, toLocationId, items are required" });
      return;
    }
    const reference = `TRF-${String(Date.now()).slice(-6)}-${Math.floor(Math.random() * 100)}`;
    const [transfer] = await db.insert(transfersTable).values({
      reference, fromLocationId, toLocationId, items, notes: notes || null, status: status || "draft",
    }).returning();
    res.status(201).json(await enrichTransfer(transfer));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  const [transfer] = await db.select().from(transfersTable).where(eq(transfersTable.id, parseInt(req.params.id)));
  if (!transfer) { res.status(404).json({ message: "Transfer not found" }); return; }
  res.json(await enrichTransfer(transfer));
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [transfer] = await db.select().from(transfersTable).where(eq(transfersTable.id, id));
    if (!transfer) { res.status(404).json({ message: "Transfer not found" }); return; }
    if (transfer.status === "done") { res.status(400).json({ message: "Already validated" }); return; }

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
    res.json(await enrichTransfer(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
