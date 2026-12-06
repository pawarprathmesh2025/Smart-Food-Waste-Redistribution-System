
import api from "./api";

// Demand Prediction
export const getDemandPrediction = async (data) => {
  const response = await api.post("/predictions/demand", data);
  return response.data;
};

// Waste Risk Prediction
export const getWasteRiskPrediction = async (data) => {
  const response = await api.post("/predictions/waste-risk", data);
  return response.data;
};

// Food Matching and Ranking
export const getMatchRanking = async (data) => {
  const response = await api.post("/predictions/matching", data);
  return response.data;
};
