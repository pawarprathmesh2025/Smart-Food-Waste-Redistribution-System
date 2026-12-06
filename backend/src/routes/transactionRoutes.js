import express from "express";
import { getTransactions, getTransaction } from "../controllers/transactionController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(authenticateToken);
router.get("/", getTransactions);
router.get("/:id", getTransaction);

export default router;
