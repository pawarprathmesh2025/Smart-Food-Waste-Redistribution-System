import express from "express";

import {
  register,
  login,
} from "../controllers/authController.js";

import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Public: Register a new user.
router.post("/register", register);

// Public: Login an existing user.
router.post("/login", login);

// ADMIN: Test administrator authorization.
router.get(
  "/admin-test",
  authenticateToken,
  authorizeRoles("ADMIN"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome, Admin!",
      user: req.user,
    });
  }
);

// Protected: Get the authenticated user's profile.
router.get(
  "/profile",
  authenticateToken,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Authentication successful!",
      user: req.user,
    });
  }
);

export default router;