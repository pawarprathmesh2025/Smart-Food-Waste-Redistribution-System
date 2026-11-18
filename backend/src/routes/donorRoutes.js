
import express from "express";

import {
  fetchAllDonors,
  addDonor,
  fetchDonorById,
  editDonor,
  removeDonor,
  reviewDonorVerification,
} from "../controllers/donorController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ADMIN: View all donor profiles.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllDonors
);

// DONOR: Create a profile for the authenticated account.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("DONOR"),
  addDonor
);

// ADMIN: Approve or reject a pending donor profile.
router.patch(
  "/:id/verification",
  authenticateToken,
  authorizeRoles("ADMIN"),
  reviewDonorVerification
);

// ADMIN or DONOR: View a donor profile.
// Controller additionally verifies donor ownership.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "DONOR"),
  fetchDonorById
);

// ADMIN or owning DONOR: Update a donor profile.
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "DONOR"),
  editDonor
);

// ADMIN: Delete a donor profile.
// Service prevents deletion when protected records reference it.
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN"),
  removeDonor
);

export default router;
