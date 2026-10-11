import express from "express";
import cors from "cors";

import healthRoutes from "./routes/healthRoutes.js";
import listingRoutes from "./routes/listingRoutes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use("/api", healthRoutes);
app.use("/api/listings", listingRoutes);

export default app;