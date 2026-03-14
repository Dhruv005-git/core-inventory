import { Router } from "express";
import { db, deliveriesTable, productsTable, locationsTable } from "@workspace/db";
import { eq, count, desc } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";
import { updateStock, createStockMove } from "../services/stockService.js";

const router = Router();
router.use(authMiddleware);

async function enrichDelivery(delivery: any) {
  const [loc] = await db.select({ id: locationsTable.id, name: locationsTable.name })
    .from(locationsTable).where(eq(locationsTable.id, delivery.sourceLocationId));
  const enrichedItems = await Promise.all(
    (delivery.items || []).map(async (item: any) => {
      const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
      return { ...item, productName: product?.name, sku: product?.sku, unitOfMeasure: product?.unitOfMeasure };
    })
  );
  return { ...delivery, sourceLocationName: loc?.name || "", items: enrichedItems };
}

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const status = req.query.status as string;

    const deliveries = status
      ? await db.select().from(deliveriesTable).where(eq(deliveriesTable.status, status as any)).orderBy(desc(deliveriesTable.createdAt)).limit(limit).offset(offset)
      : await db.select().from(deliveriesTable).orderBy(desc(deliveriesTable.createdAt)).limit(limit).offset(offset);

    const [{ count: total }] = status
      ? await db.select({ count: count() }).from(deliveriesTable).where(eq(deliveriesTable.status, status as any))
      : await db.select({ count: count() }).from(deliveriesTable);

    const enriched = await Promise.all(deliveries.map(enrichDelivery));
    res.json({ data: enriched, total: Number(total), page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { customer, sourceLocationId, items, notes, status } = req.body;
    if (!customer || !sourceLocationId || !items?.length) {
      res.status(400).json({ message: "customer, sourceLocationId, items are required" });
      return;
    }
    const reference = `DEL-${String(Date.now()).slice(-6)}-${Math.floor(Math.random() * 100)}`;
    const [delivery] = await db.insert(deliveriesTable).values({
      reference, customer, sourceLocationId, items, notes: notes || null, status: status || "draft",
    }).returning();
    res.status(201).json(await enrichDelivery(delivery));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  const [delivery] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, parseInt(req.params.id)));
  if (!delivery) { res.status(404).json({ message: "Delivery not found" }); return; }
  res.json(await enrichDelivery(delivery));
});

router.put("/:id", async (req, res) => {
  try {
    const { customer, sourceLocationId, items, notes, status } = req.body;
    const [delivery] = await db.update(deliveriesTable).set({
      customer, sourceLocationId, items, notes: notes || null, status: status || "draft",
    }).where(eq(deliveriesTable.id, parseInt(req.params.id))).returning();
    if (!delivery) { res.status(404).json({ message: "Delivery not found" }); return; }
    res.json(await enrichDelivery(delivery));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/:id/validate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [delivery] = await db.select().from(deliveriesTable).where(eq(deliveriesTable.id, id));
    if (!delivery) { res.status(404).json({ message: "Delivery not found" }); return; }
    if (delivery.status === "done") { res.status(400).json({ message: "Already validated" }); return; }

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
    res.json(await enrichDelivery(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
