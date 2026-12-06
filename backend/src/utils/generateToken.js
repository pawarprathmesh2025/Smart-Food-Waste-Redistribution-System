import jwt from "jsonwebtoken";

export const generateToken = (user) =>
  jwt.sign(
    { user_id: user.user_id, role_id: user.role_id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );

export default generateToken;