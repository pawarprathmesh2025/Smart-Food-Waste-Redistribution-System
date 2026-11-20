
import express from "express";

import {
  fetchAllRequirements,
  addRequirement,
  fetchMyRequirements,
  fetchRequirementById,
  editRequirement,
  removeRequirement,
} from "../controllers/requirementController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// RECIPIENT: Create a new food requirement.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  addRequirement
);

// ADMIN: View all recipient requirements.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllRequirements
);

// RECIPIENT: View the authenticated recipient's requirements.
// Keep this route before /:id.
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  fetchMyRequirements
);

// ADMIN or RECIPIENT: View an individual requirement.
// Controller verifies recipient ownership.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "RECIPIENT"),
  fetchRequirementById
);

// RECIPIENT: Update an owned requirement.
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  editRequirement
);

// RECIPIENT: Cancel an owned requirement.
router.patch(
  "/:id/cancel",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  removeRequirement
);

export default router;
