import { Router } from "express";
import healthRouter from "./v1/health.js";
import authRouter from "./v1/auth.js";

const router = Router();

router.use("/api/v1/health", healthRouter);
router.use("/api/v1/auth", authRouter);

export default router;
