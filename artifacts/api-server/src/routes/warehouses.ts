import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { WarehouseSchema, IdParamSchema } from "../models/warehouse.model.js";
import * as ctrl from "../controllers/warehouse.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", ctrl.listWarehouses);
router.post("/", validate(WarehouseSchema), ctrl.createWarehouse);
router.put("/:id", validate(IdParamSchema, "params"), validate(WarehouseSchema), ctrl.updateWarehouse);
router.delete("/:id", validate(IdParamSchema, "params"), ctrl.deleteWarehouse);

export default router;
