import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import * as ctrl from "../controllers/dashboard.controller.js";

const router = Router();
router.use(authMiddleware);

router.get("/", ctrl.getDashboard);

export default router;
