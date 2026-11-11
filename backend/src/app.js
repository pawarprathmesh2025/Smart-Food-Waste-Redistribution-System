import express from "express";
import cors from "cors";

import healthRoutes from "./routes/healthRoutes.js";
import donorRoutes from "./routes/donorRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api", healthRoutes);
app.use("/api/donors", donorRoutes);
app.use("/api/auth", authRoutes);

export default app;