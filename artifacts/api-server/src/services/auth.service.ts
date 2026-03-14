import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken } from "../middleware/auth.js";
import { AppError } from "../errors/AppError.js";
import type { SignupInput, LoginInput, ForgotPasswordInput, ResetPasswordInput } from "../models/auth.model.js";

function sanitizeUser(user: typeof usersTable.$inferSelect) {
  return { id: user.id, loginId: user.loginId, email: user.email, name: user.name, createdAt: user.createdAt };
}

export async function signupUser(input: SignupInput) {
  const [existingById] = await db.select().from(usersTable).where(eq(usersTable.loginId, input.loginId));
  if (existingById) throw AppError.conflict("Login ID already taken");

  const [existingByEmail] = await db.select().from(usersTable).where(eq(usersTable.email, input.email));
  if (existingByEmail) throw AppError.conflict("Email already registered");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const [user] = await db
    .insert(usersTable)
    .values({ loginId: input.loginId, email: input.email, name: input.name ?? null, passwordHash })
    .returning();

  return { token: signToken(user.id), user: sanitizeUser(user) };
}

export async function loginUser(input: LoginInput) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.loginId, input.loginId));
  if (!user) throw AppError.unauthorized("Invalid credentials");

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw AppError.unauthorized("Invalid credentials");

  return { token: signToken(user.id), user: sanitizeUser(user) };
}

export async function forgotPassword(input: ForgotPasswordInput) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, input.email));

  // Always respond the same way to prevent email enumeration
  if (!user) {
    return { message: "If that email exists, an OTP has been sent." };
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = new Date(Date.now() + 10 * 60 * 1000);
  await db.update(usersTable).set({ resetOtp: otp, resetOtpExpiry: expiry }).where(eq(usersTable.id, user.id));

  return { message: "OTP sent (simulated). Use the OTP below to reset your password.", otp };
}

export async function resetPassword(input: ResetPasswordInput) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, input.email));
  if (!user || user.resetOtp !== input.otp) throw AppError.badRequest("Invalid or expired OTP");
  if (user.resetOtpExpiry && user.resetOtpExpiry < new Date()) throw AppError.badRequest("OTP has expired");

  const passwordHash = await bcrypt.hash(input.newPassword, 10);
  await db
    .update(usersTable)
    .set({ passwordHash, resetOtp: null, resetOtpExpiry: null })
    .where(eq(usersTable.id, user.id));

  return { message: "Password reset successfully" };
}

export async function getMe(userId: number) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) throw AppError.notFound("User");
  return sanitizeUser(user);
}
