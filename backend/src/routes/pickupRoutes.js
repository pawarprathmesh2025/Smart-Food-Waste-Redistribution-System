import express from "express";
import { getPickups, getPickup, createPickup, decidePickup, cancelPickup } from "../controllers/pickupController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { ROLES } from "../utils/response.js";

const router = express.Router();
router.use(protect);

router.get("/", getPickups);
router.get("/:id", getPickup);
router.post("/", authorizeRoles(ROLES.RECIPIENT), createPickup);
router.patch("/:id/decision", authorizeRoles(ROLES.DONOR), decidePickup);
router.patch("/:id/cancel", authorizeRoles(ROLES.RECIPIENT, ROLES.ADMIN), cancelPickup);

export default router;
