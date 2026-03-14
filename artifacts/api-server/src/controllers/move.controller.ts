import { Request, Response, NextFunction } from "express";
import { getMoveHistory } from "../services/stock.service.js";

export async function getMoves(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await getMoveHistory(req.query as any));
  } catch (err) { next(err); }
}
