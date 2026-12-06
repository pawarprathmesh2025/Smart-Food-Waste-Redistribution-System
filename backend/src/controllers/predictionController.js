import {
  predictDemand,
  predictWasteRisk,
  rankMatches,
} from "../services/aiService.js";

export const getDemandPrediction = async (req, res) => {
  try {
    const result = await predictDemand(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("AI service error:", error.message);
    res.status(502).json({
      success: false,
      message: "Could not get a prediction from the AI service",
    });
  }
};

export const getWasteRiskPrediction = async (req, res) => {
  try {
    const result = await predictWasteRisk(req.body);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("AI service error (waste-risk):", error.message);
    res.status(502).json({
      success: false,
      message: "Could not get a waste-risk prediction from the AI service",
    });
  }
};

export const getMatchRanking = async (req, res) => {
  try {
    const result = await rankMatches(req.body);

    res.status(200).json({
      success: true,
      data: result,
    });

  } catch (error) {
    console.log("MATCHING ERROR:", error);
    console.log("ERROR RESPONSE:", error.response?.data);

    res.status(502).json({
      success: false,
      message: "Could not get match ranking from the AI service",
      details: error.response?.data || error.message,
    });
  }
};