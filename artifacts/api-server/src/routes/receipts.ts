import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ReceiptSchema, OperationQuerySchema } from "../models/operation.model.js";
import { IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/receipt.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(OperationQuerySchema, "query"), ctrl.listReceipts);
router.post("/", validate(ReceiptSchema), ctrl.createReceipt);
router.get("/:id", validate(IdParamSchema, "params"), ctrl.getReceipt);
router.put("/:id", validate(IdParamSchema, "params"), validate(ReceiptSchema), ctrl.updateReceipt);
router.post("/:id/validate", validate(IdParamSchema, "params"), ctrl.validateReceipt);

export default router;
