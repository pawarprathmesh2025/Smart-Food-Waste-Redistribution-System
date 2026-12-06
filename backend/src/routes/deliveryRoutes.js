
import express from "express";

import {
  getDeliveries,
  getDelivery,
  addDelivery,
  changeDeliveryStatus,
  changeVolunteer
} from "../controllers/deliveryController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", authenticateToken, getDeliveries);

router.get("/:id", authenticateToken, getDelivery);

router.post("/", authenticateToken, addDelivery);

router.put("/:id/status", authenticateToken, changeDeliveryStatus);

router.put("/:id/assign", authenticateToken, changeVolunteer);

export default router;
