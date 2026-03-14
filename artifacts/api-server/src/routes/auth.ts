import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authMiddleware, signToken, AuthRequest } from "../middleware/auth.js";

const router = Router();

router.post("/signup", async (req, res) => {
  try {
    const { loginId, email, password, name } = req.body;

    if (!loginId || loginId.length < 6 || loginId.length > 12) {
      res.status(400).json({ message: "Login ID must be 6-12 characters" });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ message: "Invalid email" });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ message: "Password must be at least 8 characters" });
      return;
    }
    if (!/[A-Z]/.test(password)) {
      res.status(400).json({ message: "Password must contain an uppercase letter" });
      return;
    }
    if (!/[a-z]/.test(password)) {
      res.status(400).json({ message: "Password must contain a lowercase letter" });
      return;
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      res.status(400).json({ message: "Password must contain a special character" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.loginId, loginId));
    if (existing.length > 0) {
      res.status(400).json({ message: "Login ID already taken" });
      return;
    }
    const existingEmail = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (existingEmail.length > 0) {
      res.status(400).json({ message: "Email already registered" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.insert(usersTable).values({ loginId, email, name: name || null, passwordHash }).returning();
    const token = signToken(user.id);

    res.status(201).json({
      token,
      user: { id: user.id, loginId: user.loginId, email: user.email, name: user.name, createdAt: user.createdAt },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { loginId, password } = req.body;
    const [user] = await db.select().from(usersTable).where(eq(usersTable.loginId, loginId));
    if (!user) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }
    const token = signToken(user.id);
    res.json({
      token,
      user: { id: user.id, loginId: user.loginId, email: user.email, name: user.name, createdAt: user.createdAt },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.json({ message: "If that email exists, an OTP has been sent.", otp: undefined });
    return;
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = new Date(Date.now() + 10 * 60 * 1000);
  await db.update(usersTable).set({ resetOtp: otp, resetOtpExpiry: expiry }).where(eq(usersTable.id, user.id));
  res.json({ message: "OTP sent (simulated). Use the OTP below to reset your password.", otp });
});

router.post("/reset-password", async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    res.status(400).json({ message: "Password must be at least 8 characters" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user || user.resetOtp !== otp) {
    res.status(400).json({ message: "Invalid or expired OTP" });
    return;
  }
  if (user.resetOtpExpiry && user.resetOtpExpiry < new Date()) {
    res.status(400).json({ message: "OTP has expired" });
    return;
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.update(usersTable).set({ passwordHash, resetOtp: null, resetOtpExpiry: null }).where(eq(usersTable.id, user.id));
  res.json({ message: "Password reset successfully" });
});

router.get("/me", authMiddleware, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) { res.status(404).json({ message: "User not found" }); return; }
  res.json({ id: user.id, loginId: user.loginId, email: user.email, name: user.name, createdAt: user.createdAt });
});

export default router;
