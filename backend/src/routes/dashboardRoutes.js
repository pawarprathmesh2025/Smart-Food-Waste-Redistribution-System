
import express from "express";

import {
  authenticateToken,
  authorizeRoles
} from "../middleware/authMiddleware.js";

import { getDashboardStats } from "../controllers/dashboardController.js";

const router = express.Router();

router.get(
  "/stats",
  authenticateToken,
  authorizeRoles(1, 2),
  getDashboardStats
);

export default router;
