import { z } from "zod";

export const WarehouseSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().nullable().optional(),
});

export const IdParamSchema = z.object({
  id: z.coerce.number().int().positive("ID must be a positive integer"),
});

export type WarehouseInput = z.infer<typeof WarehouseSchema>;
