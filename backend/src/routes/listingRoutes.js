
import express from "express";

import {
  listListings,
  getListing,
  createFoodListing,
} from "../controllers/listingController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: Get all food listings.
router.get("/", listListings);

// Public: Get a food listing by ID.
router.get("/:listingId", getListing);

// Protected: Only authenticated donors can create food listings.
router.post(
  "/",
  authenticateToken,
  authorizeRoles("DONOR"),
  createFoodListing
);

export default router;
