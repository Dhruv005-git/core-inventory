import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { AppError } from "../errors/AppError.js";

type RequestTarget = "body" | "query" | "params";

export function validate(schema: ZodSchema, target: RequestTarget = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const errors = result.error.errors.map(
        (e) => `${e.path.join(".") || "value"}: ${e.message}`
      );
      return next(AppError.badRequest("Validation failed", errors));
    }

    // Express 5 makes req.query and req.params read-only getters,
    // so we must mutate in-place rather than replace the reference.
    if (target === "body") {
      req.body = result.data;
    } else {
      Object.assign(req[target] as Record<string, unknown>, result.data);
    }

    return next();
  };
}
