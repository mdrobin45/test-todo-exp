import { Router } from "express";
import healthRouter from "./v1/health.js";

const router = Router();

router.use("/api/v1/health", healthRouter);

export default router;
