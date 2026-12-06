
import {
  predictDemand,
  predictWasteRisk,
  rankMatches,
} from "../services/aiService.js";

// Demand Prediction
export const getDemandPrediction = async (req, res) => {
  try {
    const result = await predictDemand(req.body);

    res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("AI SERVICE ERROR:", error.message);
    console.error("ERROR CODE:", error.code);
    console.error("FASTAPI STATUS:", error.response?.status);
    console.error("FASTAPI DATA:", error.response?.data);

    res.status(502).json({
      success: false,
      message: "AI service request failed",
      details: error.response?.data || error.message,
    });
  }
};

// Waste Risk Prediction
export const getWasteRiskPrediction = async (req, res) => {
  try {
    const result = await predictWasteRisk(req.body);

    res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("WASTE RISK ERROR:", error.message);
    console.error("FASTAPI DATA:", error.response?.data);

    res.status(502).json({
      success: false,
      message: "Could not get a waste-risk prediction",
      details: error.response?.data || error.message,
    });
  }
};

// Food Matching
export const getMatchRanking = async (req, res) => {
  try {
    const result = await rankMatches(req.body);

    res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.error("MATCHING ERROR:", error.message);
    console.error("FASTAPI DATA:", error.response?.data);

    res.status(502).json({
      success: false,
      message: "Could not get match ranking",
      details: error.response?.data || error.message,
    });
  }
};
