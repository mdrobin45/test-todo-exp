import type { Request, Response, NextFunction, RequestHandler } from "express";
import { ZodSchema } from "zod";
import { ValidationError } from "../utils/errors.js";

type Target = "body" | "query" | "params";

export function validate(schema: ZodSchema, target: Target = "body"): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((e) => ({
        path: e.path.join("."),
        message: e.message,
      }));
      return next(new ValidationError("Validation failed", details));
    }
    req[target] = result.data;
    return next();
  };
}
