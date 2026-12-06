import express from "express";

import {
  demandPrediction,
  wasteRiskPrediction,
  matchingPrediction
} from "../controllers/aiController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authenticateToken);

// Food demand prediction
router.post("/demand", demandPrediction);

// Food waste risk prediction
router.post("/waste-risk", wasteRiskPrediction);

// Recipient matching
router.post("/matching", matchingPrediction);

export default router;
