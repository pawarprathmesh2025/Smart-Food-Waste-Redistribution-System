
import express from "express";
import cors from "cors";

import healthRoutes from "./routes/healthRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import recipientRoutes from "./routes/recipientRoutes.js";
import requirementRoutes from "./routes/requirementRoutes.js";
import pickupRoutes from "./routes/pickupRoutes.js";
import matchingRoutes from "./routes/matchingRoutes.js";
import volunteerRoutes from "./routes/volunteerRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/recipients", recipientRoutes);
app.use("/api/requirements", requirementRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/pickups", pickupRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/transactions", transactionRoutes);


// Centralized error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "An unexpected error occurred.";

  // Handle database uniqueness conflicts.
  if (err.code === "ER_DUP_ENTRY") {
    statusCode = 409;
    message = "A record with this information already exists.";
  }

  if (
    !Number.isInteger(statusCode) ||
    statusCode < 400 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }

  if (statusCode >= 500) {
    console.error("API Error:", err);
    message = "An unexpected server error occurred.";
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
});

export default app;
