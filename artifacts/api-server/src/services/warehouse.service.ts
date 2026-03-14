import { db, warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import type { WarehouseInput } from "../models/warehouse.model.js";

export async function listWarehouses() {
  return db.select().from(warehousesTable).orderBy(warehousesTable.name);
}

export async function createWarehouse(input: WarehouseInput) {
  const [warehouse] = await db
    .insert(warehousesTable)
    .values({ name: input.name, address: input.address ?? null })
    .returning();
  return warehouse;
}

export async function updateWarehouse(id: number, input: WarehouseInput) {
  const [warehouse] = await db
    .update(warehousesTable)
    .set({ name: input.name, address: input.address ?? null })
    .where(eq(warehousesTable.id, id))
    .returning();
  if (!warehouse) throw AppError.notFound("Warehouse");
  return warehouse;
}

export async function deleteWarehouse(id: number) {
  const [wh] = await db.delete(warehousesTable).where(eq(warehousesTable.id, id)).returning();
  if (!wh) throw AppError.notFound("Warehouse");
  return { message: "Warehouse deleted" };
}
