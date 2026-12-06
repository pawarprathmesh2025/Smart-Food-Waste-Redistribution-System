import jwt from "jsonwebtoken";

export const ROLES = {
  ADMIN: 1,
  DONOR: 2,
  RECIPIENT: 3,
  VOLUNTEER: 4
};

// Verifies the "Authorization: Bearer <token>" header and sets req.user
export const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token is missing"
      });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({ success: false, message: "Token is empty" });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in backend/.env");
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error"
      });
    }

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
};

// Alias kept so every router can use either name
export const protect = authenticateToken;

export const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  const userRole = Number(req.user.role_id);

  if (!roles.map(Number).includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. You do not have permission."
    });
  }

  next();
};
