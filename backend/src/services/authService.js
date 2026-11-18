
import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Public registration is allowed only for non-admin roles.
const ALLOWED_ROLES = ["DONOR", "RECIPIENT", "VOLUNTEER"];

// Register a new user.
export const registerUser = async ({
  first_name,
  last_name,
  email,
  phone,
  password,
  role_name,
}) => {
  // Normalize role names.
  const normalizedRole = String(role_name || "")
    .trim()
    .toUpperCase();

  if (!ALLOWED_ROLES.includes(normalizedRole)) {
    const error = new Error("Invalid role selected.");
    error.statusCode = 400;
    throw error;
  }

  // Check whether the email is already registered.
  const [existingUsers] = await pool.execute(
    "SELECT user_id FROM users WHERE email = ?",
    [email]
  );

  if (existingUsers.length > 0) {
    const error = new Error("Email is already registered.");
    error.statusCode = 409;
    throw error;
  }

  // Find the role in the existing roles table.
  const [roles] = await pool.execute(
    "SELECT role_id, role_name FROM roles WHERE role_name = ?",
    [normalizedRole]
  );

  if (roles.length === 0) {
    const error = new Error("Selected role does not exist.");
    error.statusCode = 400;
    throw error;
  }

  // Hash the password.
  const passwordHash = await bcrypt.hash(password, 12);

  // Insert using our existing database columns.
  // status defaults to ACTIVE in the database.
  const [result] = await pool.execute(
    `INSERT INTO users
      (
        first_name,
        last_name,
        email,
        password_hash,
        phone,
        role_id
      )
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      first_name.trim(),
      last_name.trim(),
      email,
      passwordHash,
      phone || null,
      roles[0].role_id,
    ]
  );

  // Return safe user details.
  return {
    user_id: result.insertId,
    first_name: first_name.trim(),
    last_name: last_name.trim(),
    email,
    phone: phone || null,
    role_name: normalizedRole,
  };
};

// Login an existing user.
export const loginUser = async ({ email, password }) => {
  // Fetch user information using actual database columns.
  const [users] = await pool.execute(
    `SELECT
       u.user_id,
       u.first_name,
       u.last_name,
       u.email,
       u.phone,
       u.password_hash,
       u.status,
       r.role_name
     FROM users u
     JOIN roles r
       ON u.role_id = r.role_id
     WHERE u.email = ?`,
    [email]
  );

  if (users.length === 0) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  // Only ACTIVE accounts may log in.
  if (user.status !== "ACTIVE") {
    const error = new Error("Your account is not active.");
    error.statusCode = 403;
    throw error;
  }

  // Compare password with the stored bcrypt hash.
  const passwordMatches = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatches) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured.");
  }

  const normalizedRole = String(user.role_name)
    .trim()
    .toUpperCase();

  // Keep the existing JWT payload contract.
  const token = jwt.sign(
    {
      user_id: user.user_id,
      role_name: normalizedRole,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  // Return token and safe user information.
  return {
    token,
    user: {
      user_id: user.user_id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone: user.phone,
      role_name: normalizedRole,
    },
  };
};
