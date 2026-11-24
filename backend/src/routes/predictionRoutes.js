import express from "express";
import {
  getDemandPrediction,
  getWasteRiskPrediction,
  getMatchRanking,
} from "../controllers/predictionController.js";

const router = express.Router();

router.post("/demand", getDemandPrediction);
router.post("/waste-risk", getWasteRiskPrediction);
router.post("/matching", getMatchRanking);

export default router;