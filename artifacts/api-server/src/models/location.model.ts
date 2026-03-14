import { z } from "zod";

export const LocationSchema = z.object({
  warehouseId: z.number().int().positive("Warehouse ID is required"),
  name: z.string().min(1, "Name is required"),
  type: z.enum(["rack", "shelf", "dispatch", "production"], {
    errorMap: () => ({ message: "Type must be: rack, shelf, dispatch, or production" }),
  }),
});

export const LocationQuerySchema = z.object({
  warehouseId: z.coerce.number().int().positive().optional(),
});

export type LocationInput = z.infer<typeof LocationSchema>;
export type LocationQuery = z.infer<typeof LocationQuerySchema>;
