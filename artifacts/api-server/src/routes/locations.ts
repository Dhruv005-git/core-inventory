import { Router } from "express";
import { db, locationsTable, warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req, res) => {
  const warehouseId = req.query.warehouseId ? parseInt(req.query.warehouseId as string) : undefined;
  const query = db
    .select({
      id: locationsTable.id,
      warehouseId: locationsTable.warehouseId,
      warehouseName: warehousesTable.name,
      name: locationsTable.name,
      type: locationsTable.type,
      createdAt: locationsTable.createdAt,
    })
    .from(locationsTable)
    .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id));

  const locations = warehouseId
    ? await query.where(eq(locationsTable.warehouseId, warehouseId)).orderBy(locationsTable.name)
    : await query.orderBy(locationsTable.name);
  res.json(locations);
});

router.post("/", async (req, res) => {
  const { warehouseId, name, type } = req.body;
  if (!warehouseId || !name || !type) {
    res.status(400).json({ message: "warehouseId, name, type are required" });
    return;
  }
  const [location] = await db.insert(locationsTable).values({ warehouseId, name, type }).returning();
  const [wh] = await db.select().from(warehousesTable).where(eq(warehousesTable.id, warehouseId));
  res.status(201).json({ ...location, warehouseName: wh?.name || "" });
});

router.put("/:id", async (req, res) => {
  const { warehouseId, name, type } = req.body;
  const [location] = await db.update(locationsTable).set({ warehouseId, name, type })
    .where(eq(locationsTable.id, parseInt(req.params.id))).returning();
  if (!location) { res.status(404).json({ message: "Location not found" }); return; }
  const [wh] = await db.select().from(warehousesTable).where(eq(warehousesTable.id, location.warehouseId));
  res.json({ ...location, warehouseName: wh?.name || "" });
});

router.delete("/:id", async (req, res) => {
  const [loc] = await db.delete(locationsTable).where(eq(locationsTable.id, parseInt(req.params.id))).returning();
  if (!loc) { res.status(404).json({ message: "Location not found" }); return; }
  res.json({ message: "Location deleted" });
});

export default router;
