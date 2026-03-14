import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ProductSchema, ProductQuerySchema, IdParamSchema } from "../models/product.model.js";
import * as ctrl from "../controllers/product.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(ProductQuerySchema, "query"), ctrl.listProducts);
router.post("/", validate(ProductSchema), ctrl.createProduct);
router.get("/:id", validate(IdParamSchema, "params"), ctrl.getProduct);
router.put("/:id", validate(IdParamSchema, "params"), validate(ProductSchema), ctrl.updateProduct);
router.delete("/:id", validate(IdParamSchema, "params"), ctrl.deleteProduct);

export default router;
