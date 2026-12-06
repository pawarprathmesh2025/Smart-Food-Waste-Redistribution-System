
import express from "express";

import {
  demandPrediction,
  wasteRiskPrediction,
  matchingPrediction
} from "../controllers/aiController.js";

const router = express.Router();

// Food demand prediction
router.post("/demand", demandPrediction);

// Food waste risk prediction
router.post("/waste-risk", wasteRiskPrediction);

// Recipient matching
router.post("/matching", matchingPrediction);

// IMPORTANT: Default export
export default router;
