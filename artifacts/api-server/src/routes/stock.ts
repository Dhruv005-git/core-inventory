import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { StockQuerySchema } from "../models/operation.model.js";
import * as ctrl from "../controllers/stock.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(StockQuerySchema, "query"), ctrl.getStock);

export default router;
