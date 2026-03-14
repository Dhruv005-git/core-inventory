import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { LocationSchema, LocationQuerySchema } from "../models/location.model.js";
import { IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/location.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(LocationQuerySchema, "query"), ctrl.listLocations);
router.post("/", validate(LocationSchema), ctrl.createLocation);
router.put("/:id", validate(IdParamSchema, "params"), validate(LocationSchema), ctrl.updateLocation);
router.delete("/:id", validate(IdParamSchema, "params"), ctrl.deleteLocation);

export default router;
