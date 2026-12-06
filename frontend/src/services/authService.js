
import api from "./api";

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
