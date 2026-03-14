import { Request, Response, NextFunction } from "express";
import * as warehouseService from "../services/warehouse.service.js";

export async function listWarehouses(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await warehouseService.listWarehouses());
  } catch (err) { next(err); }
}

export async function createWarehouse(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await warehouseService.createWarehouse(req.body));
  } catch (err) { next(err); }
}

export async function updateWarehouse(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await warehouseService.updateWarehouse((req.params as any).id, req.body));
  } catch (err) { next(err); }
}

export async function deleteWarehouse(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await warehouseService.deleteWarehouse((req.params as any).id));
  } catch (err) { next(err); }
}
