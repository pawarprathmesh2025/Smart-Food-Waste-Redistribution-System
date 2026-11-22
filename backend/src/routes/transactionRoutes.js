
import express from "express";

import {
  fetchTransactions,
  fetchTransactionById,
  fetchTransactionSummary,
} from "../controllers/transactionController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All transaction reporting endpoints are ADMIN-only.
router.use(authenticateToken, authorizeRoles("ADMIN"));

// GET /api/transactions
router.get("/", fetchTransactions);

// GET /api/transactions/summary
// Register before /:transactionId to avoid route conflicts.
router.get("/summary", fetchTransactionSummary);

// GET /api/transactions/:transactionId
router.get("/:transactionId", fetchTransactionById);

export default router;
