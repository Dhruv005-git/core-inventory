import { Request, Response, NextFunction } from "express";
import { getDashboardData } from "../services/dashboard.service.js";

export async function getDashboard(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await getDashboardData());
  } catch (err) { next(err); }
}
