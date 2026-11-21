
import express from "express";

import {
  fetchAllPickupRequests,
  addPickupRequest,
  fetchMyPickupRequests,
  fetchPickupRequestById,
  removePickupRequest,
} from "../controllers/pickupController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// RECIPIENT: Create a pickup request.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  addPickupRequest
);

// ADMIN: Retrieve all pickup requests.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllPickupRequests
);

// RECIPIENT: Retrieve the authenticated user's pickup requests.
// Keep this route before /:id.
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  fetchMyPickupRequests
);

// ADMIN or RECIPIENT: Retrieve an individual pickup request.
// Controller verifies recipient ownership.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "RECIPIENT"),
  fetchPickupRequestById
);

// RECIPIENT: Cancel an owned PENDING pickup request.
router.patch(
  "/:id/cancel",
  authenticateToken,
  authorizeRoles("RECIPIENT"),
  removePickupRequest
);

export default router;
