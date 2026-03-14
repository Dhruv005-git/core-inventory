import { z } from "zod";

export const ProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().min(1, "SKU is required"),
  category: z.string().min(1, "Category is required"),
  unitOfMeasure: z.string().min(1, "Unit of measure is required"),
  description: z.string().nullable().optional(),
  lowStockThreshold: z.number().int().min(0).default(10),
});

export const ProductQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const IdParamSchema = z.object({
  id: z.coerce.number().int().positive("ID must be a positive integer"),
});

export type ProductInput = z.infer<typeof ProductSchema>;
export type ProductQuery = z.infer<typeof ProductQuerySchema>;
export type IdParam = z.infer<typeof IdParamSchema>;
