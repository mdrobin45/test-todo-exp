import { Router } from "express";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.get("/ready", (_req, res) => {
  // TODO: add DB ping when database is connected
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default router;
