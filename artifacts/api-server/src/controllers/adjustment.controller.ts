import { Request, Response, NextFunction } from "express";
import * as adjustmentService from "../services/adjustment.service.js";

export async function listAdjustments(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await adjustmentService.listAdjustments(req.query as any));
  } catch (err) { next(err); }
}

export async function getAdjustment(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await adjustmentService.getAdjustmentById((req.params as any).id));
  } catch (err) { next(err); }
}

export async function createAdjustment(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await adjustmentService.createAdjustment(req.body));
  } catch (err) { next(err); }
}
