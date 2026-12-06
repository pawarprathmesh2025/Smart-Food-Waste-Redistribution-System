import express from "express";
import { getRequirements, getRequirement, createRequirement, updateRequirement, cancelRequirement } from "../controllers/requirementController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../utils/response.js";

const router = express.Router();
router.use(authenticateToken);

router.get("/", getRequirements);
router.get("/:id", getRequirement);
router.post("/", authorizeRoles(ROLES.RECIPIENT), createRequirement);
router.put("/:id", authorizeRoles(ROLES.RECIPIENT), updateRequirement);
router.delete("/:id", authorizeRoles(ROLES.RECIPIENT), cancelRequirement);

export default router;
