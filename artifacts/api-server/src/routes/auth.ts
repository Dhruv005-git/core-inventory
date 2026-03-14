import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { SignupSchema, LoginSchema, ForgotPasswordSchema, ResetPasswordSchema } from "../models/auth.model.js";
import * as ctrl from "../controllers/auth.controller.js";

const router = Router();

router.post("/signup", validate(SignupSchema), ctrl.signup);
router.post("/login", validate(LoginSchema), ctrl.login);
router.post("/forgot-password", validate(ForgotPasswordSchema), ctrl.forgotPassword);
router.post("/reset-password", validate(ResetPasswordSchema), ctrl.resetPassword);
router.get("/me", authMiddleware, ctrl.getMe as any);

export default router;
