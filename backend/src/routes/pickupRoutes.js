
import express from "express";

import {
  getPickups,
  getPickup,
  createPickup,
  decidePickup,
  cancelPickup
} from "../controllers/pickupController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../utils/response.js";

const router = express.Router();

// All pickup routes require authentication
router.use(authenticateToken);

// Get all pickups
router.get("/", getPickups);

// Get pickup by ID
router.get("/:id", getPickup);

// Recipient requests a pickup
router.post(
  "/",
  authorizeRoles(ROLES.RECIPIENT),
  createPickup
);

// Donor accepts or rejects pickup
router.patch(
  "/:id/decision",
  authorizeRoles(ROLES.DONOR),
  decidePickup
);

// Recipient or Admin cancels pickup
router.patch(
  "/:id/cancel",
  authorizeRoles(ROLES.RECIPIENT, ROLES.ADMIN),
  cancelPickup
);

export default router;
