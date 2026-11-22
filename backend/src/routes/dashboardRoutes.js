
import express from "express";

import {
  fetchDashboardOverview,
  fetchFoodStatus,
  fetchDeliveryStatus,
  fetchVerificationStatus,
  fetchTransactionSummary,
} from "../controllers/dashboardController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All dashboard endpoints are restricted to ADMIN users.
router.use(authenticateToken, authorizeRoles("ADMIN"));

// GET /api/dashboard/overview
router.get("/overview", fetchDashboardOverview);

// GET /api/dashboard/food-status
router.get("/food-status", fetchFoodStatus);

// GET /api/dashboard/delivery-status
router.get("/delivery-status", fetchDeliveryStatus);

// GET /api/dashboard/verifications
router.get("/verifications", fetchVerificationStatus);

// GET /api/dashboard/transactions
router.get("/transactions", fetchTransactionSummary);

export default router;
