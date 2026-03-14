import { Request, Response, NextFunction } from "express";
import { getStockOverview } from "../services/stock.service.js";

export async function getStock(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await getStockOverview(req.query as any));
  } catch (err) { next(err); }
}
