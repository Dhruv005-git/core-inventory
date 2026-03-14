import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { MoveQuerySchema } from "../models/operation.model.js";
import * as ctrl from "../controllers/move.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", validate(MoveQuerySchema, "query"), ctrl.getMoves);

export default router;
