
import express from "express";

import {
  fetchAllDeliveryAssignments,
  fetchMyDeliveryAssignments,
  fetchDeliveryAssignmentById,
  assignDelivery,
  beginPickup,
  confirmFoodPickup,
  markDeliveryCompleted,
  reportDeliveryFailure,
  cancelAssignment,
} from "../controllers/deliveryController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ADMIN: View all delivery assignments.
router.get(
  "/",
  authenticateToken,
  authorizeRoles("ADMIN"),
  fetchAllDeliveryAssignments
);

// VOLUNTEER: View assignments belonging to the authenticated user.
// Keep /me before /:id.
router.get(
  "/me",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  fetchMyDeliveryAssignments
);

// ADMIN: Assign a pickup request to a volunteer.
router.post(
  "/assign",
  authenticateToken,
  authorizeRoles("ADMIN"),
  assignDelivery
);

// VOLUNTEER or ADMIN: View an individual delivery assignment.
// Controller checks ownership for volunteers.
router.get(
  "/:id",
  authenticateToken,
  authorizeRoles("ADMIN", "VOLUNTEER"),
  fetchDeliveryAssignmentById
);

// VOLUNTEER: Start travelling to collect assigned food.
router.patch(
  "/:id/start",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  beginPickup
);

// VOLUNTEER: Confirm that food has been collected.
router.patch(
  "/:id/collect",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  confirmFoodPickup
);

// VOLUNTEER: Confirm successful delivery to the recipient.
router.patch(
  "/:id/complete",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  markDeliveryCompleted
);
// VOLUNTEER: Report assignment failure before food collection.
router.patch(
  "/:id/fail",
  authenticateToken,
  authorizeRoles("VOLUNTEER"),
  reportDeliveryFailure
);

// ADMIN: Cancel an assignment before food collection.
router.patch(
  "/:id/cancel",
  authenticateToken,
  authorizeRoles("ADMIN"),
  cancelAssignment
);

export default router;
