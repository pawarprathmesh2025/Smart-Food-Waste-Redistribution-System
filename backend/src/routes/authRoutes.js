import {
  authenticateToken,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import express from "express";
import {
register,
login,
} from "../controllers/authController.js";

const router = express.Router();

// Register a new user
router.post("/register", register);

// Log in an existing user
router.post("/login", login);
// Admin-only test route
router.get(
  "/admin-test",
  authenticateToken,
  authorizeRoles("Admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome, Admin!",
      user: req.user,
    });
  }
);

export default router;

// Protected route: accessible only with a valid JWT
router.get("/profile", authenticateToken, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authentication successful!",
    user: req.user,
  });
});