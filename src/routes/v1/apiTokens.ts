import { Router } from "express";
import { z } from "zod";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";
import * as apiTokenController from "../../controllers/apiTokenController.js";

const router = Router();

const createSchema = z.object({
  name: z.string().min(1, "Token name is required").max(100),
  expiresInDays: z.number().int().positive().optional(),
});

router.use(requireAuth);

router.post("/", validate(createSchema), apiTokenController.createToken);
router.get("/", apiTokenController.listTokens);
router.delete("/:tokenId", apiTokenController.revokeToken);

export default router;
