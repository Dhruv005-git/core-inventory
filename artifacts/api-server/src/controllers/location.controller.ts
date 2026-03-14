import { Request, Response, NextFunction } from "express";
import * as locationService from "../services/location.service.js";

export async function listLocations(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await locationService.listLocations(req.query as any));
  } catch (err) { next(err); }
}

export async function createLocation(req: Request, res: Response, next: NextFunction) {
  try {
    res.status(201).json(await locationService.createLocation(req.body));
  } catch (err) { next(err); }
}

export async function updateLocation(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await locationService.updateLocation((req.params as any).id, req.body));
  } catch (err) { next(err); }
}

export async function deleteLocation(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await locationService.deleteLocation((req.params as any).id));
  } catch (err) { next(err); }
}
