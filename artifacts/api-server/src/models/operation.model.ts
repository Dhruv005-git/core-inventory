import { z } from "zod";

const OperationStatus = z.enum(["draft", "waiting", "ready", "done", "cancelled"]);
const OperationItemSchema = z.object({
  productId: z.number().int().positive("Product ID is required"),
  quantity: z.number().positive("Quantity must be positive"),
});

export const ReceiptSchema = z.object({
  supplier: z.string().min(1, "Supplier is required"),
  destinationLocationId: z.number().int().positive("Destination location is required"),
  items: z.array(OperationItemSchema).min(1, "At least one item is required"),
  notes: z.string().nullable().optional(),
  status: OperationStatus.default("draft"),
});

export const DeliverySchema = z.object({
  customer: z.string().min(1, "Customer is required"),
  sourceLocationId: z.number().int().positive("Source location is required"),
  items: z.array(OperationItemSchema).min(1, "At least one item is required"),
  notes: z.string().nullable().optional(),
  status: OperationStatus.default("draft"),
});

export const TransferSchema = z.object({
  fromLocationId: z.number().int().positive("From location is required"),
  toLocationId: z.number().int().positive("To location is required"),
  items: z.array(OperationItemSchema).min(1, "At least one item is required"),
  notes: z.string().nullable().optional(),
  status: OperationStatus.default("draft"),
}).refine((d) => d.fromLocationId !== d.toLocationId, {
  message: "From and To locations must be different",
  path: ["toLocationId"],
});

export const AdjustmentSchema = z.object({
  productId: z.number().int().positive("Product ID is required"),
  locationId: z.number().int().positive("Location ID is required"),
  newQuantity: z.number().min(0, "Quantity cannot be negative"),
  reason: z.string().nullable().optional(),
});

export const OperationQuerySchema = z.object({
  status: z.enum(["draft", "waiting", "ready", "done", "cancelled"]).optional(),
  warehouseId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const StockQuerySchema = z.object({
  productId: z.coerce.number().int().positive().optional(),
  locationId: z.coerce.number().int().positive().optional(),
  warehouseId: z.coerce.number().int().positive().optional(),
  lowStock: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const MoveQuerySchema = z.object({
  productId: z.coerce.number().int().positive().optional(),
  operationType: z.enum(["receipt", "delivery", "transfer", "adjustment"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type ReceiptInput = z.infer<typeof ReceiptSchema>;
export type DeliveryInput = z.infer<typeof DeliverySchema>;
export type TransferInput = z.infer<typeof TransferSchema>;
export type AdjustmentInput = z.infer<typeof AdjustmentSchema>;
export type OperationQuery = z.infer<typeof OperationQuerySchema>;
export type StockQuery = z.infer<typeof StockQuerySchema>;
export type MoveQuery = z.infer<typeof MoveQuerySchema>;
