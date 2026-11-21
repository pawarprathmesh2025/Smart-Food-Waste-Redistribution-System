
import express from "express";

import {
  fetchAllVolunteers,
  addVolunteer,
  fetchMyVolunteer,
  fetchVolunteerById,
  editVolunteer,
  reviewVolunteerVerification,
  changeVolunteerAvailability,
} from "../controllers/volunteerController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// VOLUNTEER: Create a profile for the authenticated account.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  addVolunteer
);

// ADMIN: View all volunteer profiles.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllVolunteers
);

// VOLUNTEER: View the authenticated user's own profile.
// Keep this route before /:id.
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  fetchMyVolunteer
);

// ADMIN: Approve or reject a pending volunteer profile.
router.patch(
  "/:id/verification",
  authenticateToken,
  authorizeRoles("ADMIN"),
  reviewVolunteerVerification
);

// ADMIN or VOLUNTEER: Change volunteer availability.
// Controller and service enforce profile ownership.
router.patch(
  "/:id/availability",
  authenticateToken,
  authorizeRoles("ADMIN", "VOLUNTEER"),
  changeVolunteerAvailability
);

// ADMIN or owning VOLUNTEER: View an individual profile.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "VOLUNTEER"),
  fetchVolunteerById
);

// ADMIN or owning VOLUNTEER: Update profile details.
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "VOLUNTEER"),
  editVolunteer
);

export default router;
