import express from "express";
import { getTransactions, getTransaction } from "../controllers/transactionController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect);

router.get("/", getTransactions);
router.get("/:id", getTransaction);

export default router;
