import express from "express";

import {
  getCategories,
  getCatalog,
  getListings,
  createListing,
  updateListing,
  cancelListing
} from "../controllers/foodController.js";

import { authenticateToken, authorizeRoles, ROLES } from "../middleware/authMiddleware.js";

const router = express.Router();

// All food routes require login
router.use(authenticateToken);

router.get("/categories", getCategories);
router.get("/catalog", getCatalog);
router.get("/", getListings);

// Only donors can manage their listings
router.post("/", authorizeRoles(ROLES.DONOR), createListing);
router.put("/:id", authorizeRoles(ROLES.DONOR), updateListing);
router.delete("/:id", authorizeRoles(ROLES.DONOR), cancelListing);

export default router;
