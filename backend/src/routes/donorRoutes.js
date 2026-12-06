import express from "express";

import { authenticateToken, authorizeRoles, ROLES } from "../middleware/authMiddleware.js";

import {
  donorDashboard,
  getMyDonations,
  addDonation,
  editDonation,
  removeDonation,
  getMyPickupRequests
} from "../controllers/donorController.js";

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles(ROLES.DONOR));

router.get("/dashboard", donorDashboard);
router.get("/pickup-requests", getMyPickupRequests);

router.get("/listings", getMyDonations);
router.post("/listings", addDonation);
router.put("/listings/:listingId", editDonation);
router.delete("/listings/:listingId", removeDonation);

export default router;
