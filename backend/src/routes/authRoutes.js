import express from "express";
import { loginUser, register, me } from "../controllers/authController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/login", loginUser);
router.post("/register", register);
router.get("/me", authenticateToken, me);

export default router;
