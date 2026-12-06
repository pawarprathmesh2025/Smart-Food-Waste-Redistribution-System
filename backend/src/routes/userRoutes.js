
import express from "express";

import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

import {
  fetchUsers,
  changeUserStatus
} from "../controllers/userController.js";

const router = express.Router();

// Only Admin can view users
router.get(
  "/",
  authenticateToken,
  authorizeRoles(1),
  fetchUsers
);

// Only Admin can update user status
router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles(1),
  changeUserStatus
);

export default router;
