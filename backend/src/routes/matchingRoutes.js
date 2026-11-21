
import express from "express";

import {
  fetchMatchingRecommendations,
} from "../controllers/matchingController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// ADMIN or DONOR: Retrieve recommendations for a food listing.
// The service and controller enforce donor ownership.
router.get(
  "/listings/:listingId",
  authenticateToken,
  authorizeRoles("ADMIN", "DONOR"),
  fetchMatchingRecommendations
);

export default router;
