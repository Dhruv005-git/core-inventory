import { Request, Response, NextFunction } from "express";
import * as deliveryService from "../services/delivery.service.js";

export async function listDeliveries(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await deliveryService.listDeliveries(req.query as any));
  } catch (err) { next(err); }
}

export async function getDelivery(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await deliveryService.getDeliveryById((req.params as any).id));
  } catch (err) { next(err); }
}

export async function createDelivery(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await deliveryService.createDelivery(req.body));
  } catch (err) { next(err); }
}

export async function updateDelivery(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await deliveryService.updateDelivery((req.params as any).id, req.body));
  } catch (err) { next(err); }
}

export async function validateDelivery(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await deliveryService.validateDelivery((req.params as any).id));
  } catch (err) { next(err); }
}
