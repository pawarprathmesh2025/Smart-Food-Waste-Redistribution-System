
import express from "express";

import {
  fetchAllRecipients,
  addRecipient,
  fetchMyRecipient,
  fetchRecipientById,
  editRecipient,
  reviewRecipientVerification,
} from "../controllers/recipientController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// RECIPIENT: Create a profile for the authenticated account.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  addRecipient
);

// ADMIN: View all recipient profiles.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllRecipients
);

// RECIPIENT: View the authenticated user's own profile.
// Keep this route before /:id.
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  fetchMyRecipient
);

// ADMIN: Approve or reject a pending recipient profile.
router.patch(
  "/:id/verification",
  authenticateToken,
  authorizeRoles("ADMIN"),
  reviewRecipientVerification
);

// ADMIN or RECIPIENT: View an individual profile.
// Controller verifies recipient ownership.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "RECIPIENT"),
  fetchRecipientById
);

// ADMIN or owning RECIPIENT: Update a profile.
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "RECIPIENT"),
  editRecipient
);

export default router;
