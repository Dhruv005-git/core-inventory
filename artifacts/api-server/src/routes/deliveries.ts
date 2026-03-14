import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { DeliverySchema, OperationQuerySchema } from "../models/operation.model.js";
import { IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/delivery.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(OperationQuerySchema, "query"), ctrl.listDeliveries);
router.post("/", validate(DeliverySchema), ctrl.createDelivery);
router.get("/:id", validate(IdParamSchema, "params"), ctrl.getDelivery);
router.put("/:id", validate(IdParamSchema, "params"), validate(DeliverySchema), ctrl.updateDelivery);
router.post("/:id/validate", validate(IdParamSchema, "params"), ctrl.validateDelivery);

export default router;
