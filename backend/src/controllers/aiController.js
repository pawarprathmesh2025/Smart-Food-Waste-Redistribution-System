
import {
  predictDemand,
  predictWasteRisk,
  rankMatches
} from "../services/aiService.js";

// 1. Food Demand Prediction
export const demandPrediction = async (req, res, next) => {
  try {
    const result = await predictDemand(req.body);

    res.status(200).json({
      success: true,
      message: "Food demand prediction successful",
      data: result
    });

  } catch (error) {
    next(error);
  }
};


// 2. Food Waste Risk Prediction
export const wasteRiskPrediction = async (req, res, next) => {
  try {
    const result = await predictWasteRisk(req.body);

    res.status(200).json({
      success: true,
      message: "Food waste risk prediction successful",
      data: result
    });

  } catch (error) {
    next(error);
  }
};


// 3. Recipient Matching Prediction
export const matchingPrediction = async (req, res, next) => {
  try {
    const result = await rankMatches(req.body);

    res.status(200).json({
      success: true,
      message: "Recipient matching successful",
      data: result
    });

  } catch (error) {
    next(error);
  }
};
