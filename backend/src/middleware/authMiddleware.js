import jwt from "jsonwebtoken";

export const authenticateToken = (req, res, next) => {
// Read the Authorization header
const authHeader = req.headers.authorization;

// Check whether the token was provided
if (!authHeader || !authHeader.startsWith("Bearer ")) {
return res.status(401).json({
success: false,
message: "Access denied. Authentication token is required.",
});
}

const token = authHeader.split(" ")[1];

try {
// Verify the token
const decoded = jwt.verify(token, process.env.JWT_SECRET);


// Attach authenticated user details to the request
req.user = decoded;

next();


} catch (error) {
return res.status(401).json({
success: false,
message: "Invalid or expired authentication token.",
});
}
};
export const authorizeRoles = (...allowedRoles) => {
return (req, res, next) => {
// Ensure the user is authenticated
if (!req.user) {
return res.status(401).json({
success: false,
message: "Authentication required.",
});
}

// Check whether the user's role is permitted
if (!allowedRoles.includes(req.user.role_name)) {
  return res.status(403).json({
    success: false,
    message: "Access denied. You do not have permission to perform this action.",
  });
}
next();
};
};