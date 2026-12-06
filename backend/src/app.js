
import express from "express";
import cors from "cors";

import predictionRoutes from "./routes/predictionRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";
import foodRoutes from "./routes/foodRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import locationRoutes from "./routes/locationRoutes.js";
import pickupRoutes from "./routes/pickupRoutes.js";
import recipientRoutes from "./routes/recipientRoutes.js";
import requirementRoutes from "./routes/requirementRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import volunteerRoutes from "./routes/volunteerRoutes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Backend is running"
  });
});

// API routes
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/donor", donorRoutes);
app.use(express.json());
app.use("/api/ai", aiRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/food", listingRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/pickups", pickupRoutes);
app.use("/api/recipients", recipientRoutes);
app.use("/api/requirements", requirementRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/volunteers", volunteerRoutes);



// Error handler - always after API routes
app.use(errorHandler);

export default app;
