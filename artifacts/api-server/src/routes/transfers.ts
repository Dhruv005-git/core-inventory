import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { TransferSchema, OperationQuerySchema } from "../models/operation.model.js";
import { IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/transfer.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(OperationQuerySchema, "query"), ctrl.listTransfers);
router.post("/", validate(TransferSchema), ctrl.createTransfer);
router.get("/:id", validate(IdParamSchema, "params"), ctrl.getTransfer);
router.post("/:id/validate", validate(IdParamSchema, "params"), ctrl.validateTransfer);

export default router;
