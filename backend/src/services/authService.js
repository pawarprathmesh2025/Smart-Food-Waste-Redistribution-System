import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const registerUser = async ({
  name,
  email,
  phone,
  password,
  role_name,
}) => {
  // Check whether the email is already registered
  const [existingUsers] = await pool.execute(
    "SELECT user_id FROM users WHERE email = ?",
    [email]
  );

  if (existingUsers.length > 0) {
    const error = new Error("Email is already registered.");
    error.statusCode = 409;
    throw error;
  }

  // Allow public registration only for non-admin roles
  const allowedRoles = ["Donor", "Recipient", "Volunteer"];

  if (!allowedRoles.includes(role_name)) {
    const error = new Error("Invalid role selected.");
    error.statusCode = 400;
    throw error;
  }

  // Find the selected role in the database
  const [roles] = await pool.execute(
    "SELECT role_id FROM roles WHERE role_name = ?",
    [role_name]
  );

  if (roles.length === 0) {
    const error = new Error("Selected role does not exist.");
    error.statusCode = 400;
    throw error;
  }

  // Hash the password before saving it
  const hashedPassword = await bcrypt.hash(password, 12);

  // Insert the new user into MySQL
  const [result] = await pool.execute(
    `INSERT INTO users
      (name, email, phone, password, role_id)
     VALUES (?, ?, ?, ?, ?)`,
    [
      name,
      email,
      phone || null,
      hashedPassword,
      roles[0].role_id,
    ]
  );

  // Return safe user details without the password
  return {
    user_id: result.insertId,
    name,
    email,
    phone: phone || null,
    role_name,
  };
};
export const loginUser = async ({ email, password }) => {
  // Find the user by email
  const [users] = await pool.execute(
    `SELECT
       u.user_id,
       u.name,
       u.email,
       u.phone,
       u.password,
       u.is_active,
       r.role_name
     FROM users u
     JOIN roles r ON u.role_id = r.role_id
     WHERE u.email = ?`,
    [email]
  );

  // Check whether the user exists
  if (users.length === 0) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  const user = users[0];

  // Check whether the account is active
  if (!user.is_active) {
    const error = new Error("Your account is inactive.");
    error.statusCode = 403;
    throw error;
  }

  // Compare the entered password with the stored hash
  const passwordMatches = await bcrypt.compare(
    password,
    user.password
  );

  if (!passwordMatches) {
    const error = new Error("Invalid email or password.");
    error.statusCode = 401;
    throw error;
  }

  // Generate a JWT token
const token = jwt.sign(
  {
    user_id: user.user_id,
    role_name: user.role_name,
  },
  process.env.JWT_SECRET,
  { expiresIn: "1h" }
);

// Return the token and safe user details
return {
  token,
  user: {
    user_id: user.user_id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role_name: user.role_name,
  },
};
};