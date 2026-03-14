import { Request, Response, NextFunction } from "express";
import * as receiptService from "../services/receipt.service.js";

export async function listReceipts(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await receiptService.listReceipts(req.query as any));
  } catch (err) { next(err); }
}

export async function getReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await receiptService.getReceiptById((req.params as any).id));
  } catch (err) { next(err); }
}

export async function createReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await receiptService.createReceipt(req.body));
  } catch (err) { next(err); }
}

export async function updateReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await receiptService.updateReceipt((req.params as any).id, req.body));
  } catch (err) { next(err); }
}

export async function validateReceipt(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await receiptService.validateReceipt((req.params as any).id));
  } catch (err) { next(err); }
}
