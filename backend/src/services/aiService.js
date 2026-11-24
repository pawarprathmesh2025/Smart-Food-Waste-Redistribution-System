import axios from "axios";

const aiClient = axios.create({
  baseURL: process.env.AI_SERVICE_URL || "http://127.0.0.1:8000",
  timeout: 10000,
});

// Calls FastAPI to predict food demand
export const predictDemand = async (inputData) => {
  const response = await aiClient.post("/api/demand/predict", inputData);
  return response.data;
};

// Calls FastAPI to predict waste risk
export const predictWasteRisk = async (inputData) => {
  const response = await aiClient.post("/api/waste-risk/predict", inputData);
  return response.data;
};

// Calls FastAPI to rank matches
export const rankMatches = async (inputData) => {
  const response = await aiClient.post("/api/matching/rank", inputData);
  return response.data;
};