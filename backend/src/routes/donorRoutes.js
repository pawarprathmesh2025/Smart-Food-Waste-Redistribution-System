
import express from "express";

import {
  authenticateToken,
  authorizeRoles,
  ROLES
} from "../middleware/authMiddleware.js";

import {
  donorDashboard,
  getMyDonations,
  addDonation,
  editDonation,
  removeDonation
} from "../controllers/donorController.js";

const router = express.Router();

// Authentication and Donor authorization
router.use(authenticateToken);

router.use((req, res, next) => {
  console.log("DONOR ROUTE USER:", req.user);
  console.log("EXPECTED DONOR ROLE:", ROLES.DONOR);
  next();
});

router.use(authorizeRoles(ROLES.DONOR));

// Donor dashboard
router.get("/dashboard", donorDashboard);

// View all my donations
router.get("/listings", getMyDonations);

// Add food donation
router.post("/listings", addDonation);

// Update food donation
router.put("/listings/:listingId", editDonation);

// Cancel food donation
router.delete("/listings/:listingId", removeDonation);

export default router;
