
import jwt from "jsonwebtoken";

// Authenticate requests using JWT.
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Check whether the token was provided.
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      message: "Access denied. Authentication token is required.",
    });
  }

  const [scheme, token, ...extraParts] = authHeader.trim().split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token ||
    extraParts.length > 0
  ) {
    return res.status(401).json({
      success: false,
      message: "A valid Bearer token is required.",
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: "Authentication service is not configured.",
    });
  }

  try {
    // Verify the JWT.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (typeof decoded !== "object" || decoded === null) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token payload.",
      });
    }

    // Support Mansi's JWT fields and the standardized fields.
    const userId = decoded.user_id ?? decoded.userId;
    const roleName = decoded.role_name ?? decoded.role;

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      typeof roleName !== "string" ||
      !roleName.trim()
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token payload.",
      });
    }

    const normalizedRole = roleName.trim().toUpperCase();

    // Attach a standardized authenticated user object.
    req.user = {
      ...decoded,
      userId,
      role: normalizedRole,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

// Authorize requests based on user roles.
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const userRole = String(req.user.role || "")
      .trim()
      .toUpperCase();

    const normalizedAllowedRoles = allowedRoles.map((role) =>
      String(role).trim().toUpperCase()
    );

    if (!normalizedAllowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to perform this action.",
      });
    }

    next();
  };
};
