import { db, locationsTable, warehousesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import type { LocationInput, LocationQuery } from "../models/location.model.js";

async function enrichLocation(location: typeof locationsTable.$inferSelect) {
  const [wh] = await db.select({ name: warehousesTable.name }).from(warehousesTable).where(eq(warehousesTable.id, location.warehouseId));
  return { ...location, warehouseName: wh?.name ?? "" };
}

export async function listLocations(query: LocationQuery) {
  const base = db
    .select({
      id: locationsTable.id,
      warehouseId: locationsTable.warehouseId,
      warehouseName: warehousesTable.name,
      name: locationsTable.name,
      type: locationsTable.type,
      createdAt: locationsTable.createdAt,
    })
    .from(locationsTable)
    .leftJoin(warehousesTable, eq(locationsTable.warehouseId, warehousesTable.id))
    .orderBy(locationsTable.name);

  return query.warehouseId
    ? base.where(eq(locationsTable.warehouseId, query.warehouseId))
    : base;
}

export async function createLocation(input: LocationInput) {
  const [location] = await db
    .insert(locationsTable)
    .values({ warehouseId: input.warehouseId, name: input.name, type: input.type })
    .returning();
  return enrichLocation(location);
}

export async function updateLocation(id: number, input: LocationInput) {
  const [location] = await db
    .update(locationsTable)
    .set({ warehouseId: input.warehouseId, name: input.name, type: input.type })
    .where(eq(locationsTable.id, id))
    .returning();
  if (!location) throw AppError.notFound("Location");
  return enrichLocation(location);
}

export async function deleteLocation(id: number) {
  const [loc] = await db.delete(locationsTable).where(eq(locationsTable.id, id)).returning();
  if (!loc) throw AppError.notFound("Location");
  return { message: "Location deleted" };
}
