
import { registerUser, loginUser } from "../services/authService.js";

export const register = async (req, res, next) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      password,
      role_name,
    } = req.body ?? {};

    // Validate first name and last name.
    if (
      typeof first_name !== "string" ||
      !first_name.trim() ||
      first_name.trim().length > 50 ||
      typeof last_name !== "string" ||
      !last_name.trim() ||
      last_name.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid first name and last name are required.",
      });
    }

    // Validate email.
    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    // Validate password.
    if (
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    // Validate role.
    if (
      typeof role_name !== "string" ||
      !role_name.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid role is required.",
      });
    }

    // Validate optional phone number.
    if (
      phone !== undefined &&
      phone !== null &&
      (
        typeof phone !== "string" ||
        phone.trim().length > 15
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Phone number must not exceed 15 characters.",
      });
    }

    // Register the user using the existing database schema.
    const user = await registerUser({
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: normalizedEmail,
      phone: typeof phone === "string"
        ? phone.trim() || undefined
        : undefined,
      password,
      role_name: role_name.trim().toUpperCase(),
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// Login an existing user.
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const user = await loginUser({
      email: email.trim().toLowerCase(),
      password,
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};
