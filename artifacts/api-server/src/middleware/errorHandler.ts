import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  // Known application error
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  // Postgres unique constraint violation
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as any).code === "23505"
  ) {
    const detail = (err as any).detail as string | undefined;
    const field = detail?.match(/\(([^)]+)\)/)?.[1] ?? "field";
    res.status(409).json({ message: `${field} already exists` });
    return;
  }

  // Postgres foreign key violation
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as any).code === "23503"
  ) {
    res.status(400).json({ message: "Referenced record does not exist" });
    return;
  }

  // Unknown errors — log and respond with 500
  console.error("[Unhandled Error]", err);
  res.status(500).json({ message: "Internal server error" });
}
