import express from "express";
import cors from "cors";

import predictionRoutes from "./routes/predictionRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import foodRoutes from "./routes/foodRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

const app = express();

// CORS: FRONTEND_URL may hold several comma-separated origins
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error(`CORS blocked for origin ${origin}`));
    },
    credentials: true
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Backend is running" });
});

// API routes
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/donor", donorRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/locations", locationRoutes);

// Must stay last
app.use(notFound);
app.use(errorHandler);

export default app;
