import { Request, Response, NextFunction } from "express";
import * as transferService from "../services/transfer.service.js";

export async function listTransfers(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await transferService.listTransfers(req.query as any));
  } catch (err) { next(err); }
}

export async function getTransfer(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await transferService.getTransferById((req.params as any).id));
  } catch (err) { next(err); }
}

export async function createTransfer(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await transferService.createTransfer(req.body));
  } catch (err) { next(err); }
}

export async function validateTransfer(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await transferService.validateTransfer((req.params as any).id));
  } catch (err) { next(err); }
}
