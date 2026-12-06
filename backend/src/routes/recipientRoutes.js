import express from "express";
import { getMe, updateMe, listRecipients, getRecipient } from "../controllers/recipientController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../utils/response.js";

const router = express.Router();
router.use(authenticateToken);
router.get("/me", authorizeRoles(ROLES.RECIPIENT), getMe);
router.put("/me", authorizeRoles(ROLES.RECIPIENT), updateMe);
router.get("/", authorizeRoles(ROLES.ADMIN, ROLES.DONOR), listRecipients);
router.get("/:id", authorizeRoles(ROLES.ADMIN, ROLES.DONOR), getRecipient);

export default router;
