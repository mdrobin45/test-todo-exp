import { Router } from "express";
import healthRouter from "./v1/health.js";
import authRouter from "./v1/auth.js";
import apiTokensRouter from "./v1/apiTokens.js";

const router = Router();

router.use("/api/v1/health", healthRouter);
router.use("/api/v1/auth", authRouter);
router.use("/api/v1/tokens", apiTokensRouter);

export default router;
