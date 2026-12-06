import express from "express";

import {
  getFoodCategories,
  getFoodListings,
  addFoodListing,
  updateFoodListing,
  deleteFoodListing
} from "../controllers/listingController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All food listing routes require login
router.use(authenticateToken);

// Get categories
router.get("/categories", getFoodCategories);

// Get food listings
router.get("/", getFoodListings);

// Add food listing (Donor only)
router.post("/", authorizeRoles(2), addFoodListing);

// Update food listing (Donor only)
router.put("/:id", authorizeRoles(2), updateFoodListing);

// Cancel food listing (Donor only)
router.delete("/:id", authorizeRoles(2), deleteFoodListing);

export default router;