import type { Request, Response, NextFunction, RequestHandler } from "express";
import { authService } from "../services/authService.js";
import type { JwtPayload } from "../services/authService.js";
import { AuthError, ForbiddenError } from "../utils/errors.js";
import type { UserRole } from "../models/user.js";

// Extend Express Request to carry the authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const requireAuth: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(new AuthError("Missing or malformed Authorization header"));
  }
  const token = header.slice(7);
  try {
    req.user = authService.verifyAccessToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
};

export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AuthError());
    if (!roles.includes(req.user.role as UserRole)) {
      return next(new ForbiddenError());
    }
    return next();
  };
}
