import express from "express";
import { getMe, updateMe, listVolunteers, getVolunteer } from "../controllers/volunteerController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../utils/response.js";

const router = express.Router();
router.use(authenticateToken);

router.get("/me", authorizeRoles(ROLES.VOLUNTEER), getMe);
router.put("/me", authorizeRoles(ROLES.VOLUNTEER), updateMe);
router.get("/", authorizeRoles(ROLES.ADMIN), listVolunteers);
router.get("/:id", authorizeRoles(ROLES.ADMIN), getVolunteer);

export default router;
