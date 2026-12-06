
import api from "./api";

// ===============================
// AUTHENTICATION APIs
// ===============================

// Login user
export const loginUser = async (email, password) => {
  const response = await api.post("/api/auth/login", {
    email,
    password,
  });

  return response.data;
};

// Register user
export const registerUser = async (userData) => {
  const response = await api.post("/api/auth/register", userData);

  return response.data;
};

// ===============================
// AI SERVICE APIs
// ===============================

// Demand Prediction
export const predictDemand = async (payload) => {
  const response = await api.post("/predictions/demand", payload);
  return response.data;
};

// Waste Risk Prediction
export const predictWasteRisk = async (payload) => {
  const response = await api.post("/predictions/waste-risk", payload);
  return response.data;
};

// Recipient Matching
export const matchRecipients = async (payload) => {
  const response = await api.post("/predictions/matching", payload);
  return response.data;
};

// Export API instance
export default api;
