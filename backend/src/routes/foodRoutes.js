
import express from "express";

import {
  getCategories,
  getListings,
  createListing,
  updateListing,
  cancelListing
} from "../controllers/foodController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All food routes require authentication
router.use(authenticateToken);

// Read categories and listings
router.get("/categories", getCategories);
router.get("/", getListings);

// Only donors can manage food listings
router.post("/", authorizeRoles(2), createListing);
router.put("/:id", authorizeRoles(2), updateListing);
router.delete("/:id", authorizeRoles(2), cancelListing);

export default router;
