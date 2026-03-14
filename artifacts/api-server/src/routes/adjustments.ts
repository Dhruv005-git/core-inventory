import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AdjustmentSchema, OperationQuerySchema } from "../models/operation.model.js";
import { IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/adjustment.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(OperationQuerySchema, "query"), ctrl.listAdjustments);
router.post("/", validate(AdjustmentSchema), ctrl.createAdjustment);
router.get("/:id", validate(IdParamSchema, "params"), ctrl.getAdjustment);

export default router;
