import express from "express";
import cors from "cors";
import predictionRoutes from "./routes/predictionRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Backend is running" });
});

// Routes
app.use("/api", healthRoutes);

app.use("/api/predictions", predictionRoutes);

export default app;