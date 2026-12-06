
import express from "express";

import {
  getLocations,
  getLocationById,
  addLocation,
  updateLocation,
  deleteLocation
} from "../controllers/locationController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// All location routes require authentication
router.use(authenticateToken);

// GET all locations
router.get("/", getLocations);

// GET location by ID
router.get("/:id", getLocationById);

// ADD location
router.post("/", addLocation);

// UPDATE location
router.put("/:id", updateLocation);

// DELETE location
router.delete("/:id", deleteLocation);

export default router;
