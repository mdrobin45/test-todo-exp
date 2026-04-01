import type { Request, Response, NextFunction } from "express";
import { apiTokenService } from "../services/apiTokenService.js";

export async function createToken(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, expiresInDays } = req.body as { name: string; expiresInDays?: number };
    const result = await apiTokenService.create(req.user!.sub, name, expiresInDays);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listTokens(req: Request, res: Response, next: NextFunction) {
  try {
    const tokens = await apiTokenService.list(req.user!.sub);
    res.json({ tokens });
  } catch (err) {
    next(err);
  }
}

export async function revokeToken(req: Request, res: Response, next: NextFunction) {
  try {
    await apiTokenService.revoke(req.user!.sub, req.params["tokenId"] as string);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
