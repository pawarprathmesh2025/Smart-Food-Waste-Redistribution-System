
import jwt from "jsonwebtoken";

// ==========================================
// 1. AUTHENTICATION MIDDLEWARE
// ==========================================

export const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    console.log("\n========== AUTHENTICATION ==========");
    console.log("REQUEST METHOD:", req.method);
    console.log("REQUEST URL:", req.originalUrl);
    console.log("AUTH HEADER EXISTS:", !!authHeader);

    // Check Authorization header
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: "Authorization header is missing"
      });
    }

    // Check Bearer format
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization must use Bearer Token"
      });
    }

    // Extract token
    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token is empty"
      });
    }

    // Check JWT secret
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error"
      });
    }

    console.log("TOKEN LENGTH:", token.length);
    console.log("TOKEN PARTS:", token.split(".").length);

    // Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Store decoded user information
    req.user = decoded;

    console.log("JWT VERIFIED SUCCESSFULLY");
    console.log("USER ID:", decoded.user_id);
    console.log("USER ROLE:", decoded.role_id);

    next();

  } catch (error) {
    console.error("JWT ERROR:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};


// ==========================================
// 2. ROLE AUTHORIZATION MIDDLEWARE
// ==========================================

export const authorizeRoles = (...roles) => {

  return (req, res, next) => {

    console.log("\n========== ROLE AUTHORIZATION ==========");

    // Check authenticated user
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "User authentication required"
      });
    }

    const userRole = Number(req.user.role_id);

    const allowedRoles = roles.map(Number);

    console.log("USER ROLE:", userRole);
    console.log("ALLOWED ROLES:", allowedRoles);

    // Check role permission
    if (
      !Number.isInteger(userRole) ||
      !allowedRoles.includes(userRole)
    ) {
      console.log("ACCESS DENIED");

      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission."
      });
    }

    console.log("ACCESS GRANTED");

    next();
  };
};


// ==========================================
// 3. ROLE ID CONSTANTS
// ==========================================

export const ROLES = {
  ADMIN: 1,
  DONOR: 2,
  RECIPIENT: 3,
  VOLUNTEER: 4
};
