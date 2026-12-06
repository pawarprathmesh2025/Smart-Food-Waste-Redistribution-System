
import pool from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const loginUser = async (req, res) => {
  try {

    // =====================================
    // 1. GET LOGIN DETAILS
    // =====================================

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // =====================================
    // 2. FIND USER IN DATABASE
    // =====================================

    const [users] = await pool.query(
      `SELECT
          user_id,
          role_id,
          first_name,
          last_name,
          email,
          password_hash,
          phone,
          status
       FROM users
       WHERE email = ?
       LIMIT 1`,
      [normalizedEmail]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const user = users[0];

    // =====================================
    // 3. CHECK ACCOUNT STATUS
    // =====================================

    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: "Your account is not active"
      });
    }

    // =====================================
    // 4. VERIFY PASSWORD
    // =====================================

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // =====================================
    // 5. CHECK JWT SECRET
    // =====================================

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing in .env");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error"
      });
    }

    // =====================================
    // 6. GENERATE JWT TOKEN
    // =====================================

    const payload = {
      user_id: Number(user.user_id),
      role_id: Number(user.role_id),
      email: user.email
    };

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    console.log("========== LOGIN SUCCESS ==========");
    console.log("USER ID:", user.user_id);
    console.log("EMAIL:", user.email);
    console.log("ROLE ID:", Number(user.role_id));
    console.log("JWT GENERATED SUCCESSFULLY");

    // =====================================
    // 7. SEND RESPONSE
    // =====================================

    return res.status(200).json({
      success: true,
      message: "Login successful",

      token,

      user: {
        user_id: Number(user.user_id),
        role_id: Number(user.role_id),
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        status: user.status
      }
    });

  } catch (error) {

    console.error("LOGIN ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
