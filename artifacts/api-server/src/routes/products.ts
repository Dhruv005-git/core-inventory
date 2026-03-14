import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, ilike, or, sql, count } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20));
    const offset = (page - 1) * limit;
    const search = req.query.search as string;
    const category = req.query.category as string;

    let query = db.select().from(productsTable);
    let countQuery = db.select({ count: count() }).from(productsTable);

    const conditions = [];
    if (search) {
      conditions.push(or(ilike(productsTable.sku, `%${search}%`), ilike(productsTable.name, `%${search}%`)));
    }
    if (category) {
      conditions.push(eq(productsTable.category, category));
    }

    const products = await (conditions.length > 0
      ? query.where(conditions.length === 1 ? conditions[0]! : sql`${conditions[0]} AND ${conditions[1]}`)
      : query
    ).limit(limit).offset(offset).orderBy(productsTable.createdAt);

    const [{ count: total }] = await (conditions.length > 0
      ? countQuery.where(conditions.length === 1 ? conditions[0]! : sql`${conditions[0]} AND ${conditions[1]}`)
      : countQuery
    );

    res.json({ data: products, total: Number(total), page, limit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, sku, category, unitOfMeasure, description, lowStockThreshold } = req.body;
    if (!name || !sku || !category || !unitOfMeasure) {
      res.status(400).json({ message: "name, sku, category, unitOfMeasure are required" });
      return;
    }
    const [product] = await db.insert(productsTable).values({
      name, sku, category, unitOfMeasure, description: description || null,
      lowStockThreshold: lowStockThreshold ?? 10,
    }).returning();
    res.status(201).json(product);
  } catch (err: any) {
    if (err.code === "23505") { res.status(400).json({ message: "SKU already exists" }); return; }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/:id", async (req, res) => {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, parseInt(req.params.id)));
  if (!product) { res.status(404).json({ message: "Product not found" }); return; }
  res.json(product);
});

router.put("/:id", async (req, res) => {
  try {
    const { name, sku, category, unitOfMeasure, description, lowStockThreshold } = req.body;
    const [product] = await db.update(productsTable).set({
      name, sku, category, unitOfMeasure, description: description || null,
      lowStockThreshold: lowStockThreshold ?? 10,
    }).where(eq(productsTable.id, parseInt(req.params.id))).returning();
    if (!product) { res.status(404).json({ message: "Product not found" }); return; }
    res.json(product);
  } catch (err: any) {
    if (err.code === "23505") { res.status(400).json({ message: "SKU already exists" }); return; }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.delete("/:id", async (req, res) => {
  const [product] = await db.delete(productsTable).where(eq(productsTable.id, parseInt(req.params.id))).returning();
  if (!product) { res.status(404).json({ message: "Product not found" }); return; }
  res.json({ message: "Product deleted" });
});

export default router;
