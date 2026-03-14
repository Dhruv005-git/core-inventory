import { Router } from "express";
import { db, warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (_req, res) => {
  const warehouses = await db.select().from(warehousesTable).orderBy(warehousesTable.name);
  res.json(warehouses);
});

router.post("/", async (req, res) => {
  const { name, address } = req.body;
  if (!name) { res.status(400).json({ message: "name is required" }); return; }
  const [warehouse] = await db.insert(warehousesTable).values({ name, address: address || null }).returning();
  res.status(201).json(warehouse);
});

router.put("/:id", async (req, res) => {
  const { name, address } = req.body;
  const [warehouse] = await db.update(warehousesTable).set({ name, address: address || null })
    .where(eq(warehousesTable.id, parseInt(req.params.id))).returning();
  if (!warehouse) { res.status(404).json({ message: "Warehouse not found" }); return; }
  res.json(warehouse);
});

router.delete("/:id", async (req, res) => {
  const [wh] = await db.delete(warehousesTable).where(eq(warehousesTable.id, parseInt(req.params.id))).returning();
  if (!wh) { res.status(404).json({ message: "Warehouse not found" }); return; }
  res.json({ message: "Warehouse deleted" });
});

export default router;
