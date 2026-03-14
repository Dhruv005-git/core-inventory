import { db, productsTable } from "@workspace/db";
import { eq, ilike, or, and, count } from "drizzle-orm";
import { AppError } from "../errors/AppError.js";
import type { ProductInput, ProductQuery } from "../models/product.model.js";

export async function listProducts(query: ProductQuery) {
  const { page, limit, search, category } = query;
  const offset = (page - 1) * limit;

  const conditions = [];
  if (search) conditions.push(or(ilike(productsTable.sku, `%${search}%`), ilike(productsTable.name, `%${search}%`))!);
  if (category) conditions.push(eq(productsTable.category, category));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [products, [{ count: total }]] = await Promise.all([
    db.select().from(productsTable).where(where).orderBy(productsTable.createdAt).limit(limit).offset(offset),
    db.select({ count: count() }).from(productsTable).where(where),
  ]);

  return { data: products, total: Number(total), page, limit };
}

export async function getProductById(id: number) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) throw AppError.notFound("Product");
  return product;
}

export async function createProduct(input: ProductInput) {
  const [product] = await db
    .insert(productsTable)
    .values({
      name: input.name,
      sku: input.sku,
      category: input.category,
      unitOfMeasure: input.unitOfMeasure,
      description: input.description ?? null,
      lowStockThreshold: input.lowStockThreshold,
    })
    .returning();
  return product;
}

export async function updateProduct(id: number, input: ProductInput) {
  const [product] = await db
    .update(productsTable)
    .set({
      name: input.name,
      sku: input.sku,
      category: input.category,
      unitOfMeasure: input.unitOfMeasure,
      description: input.description ?? null,
      lowStockThreshold: input.lowStockThreshold,
    })
    .where(eq(productsTable.id, id))
    .returning();

  if (!product) throw AppError.notFound("Product");
  return product;
}

export async function deleteProduct(id: number) {
  const [product] = await db.delete(productsTable).where(eq(productsTable.id, id)).returning();
  if (!product) throw AppError.notFound("Product");
  return { message: "Product deleted" };
}
