import { registerUser, loginUser } from "../services/authService.js";

export const register = async (req, res, next) => {
try {
const { name, email, phone, password, role_name } = req.body;


// Validate required fields
if (
  typeof name !== "string" ||
  !name.trim() ||
  typeof email !== "string" ||
  !email.trim() ||
  typeof password !== "string" ||
  password.length < 8 ||
  typeof role_name !== "string"
) {
  return res.status(400).json({
    success: false,
    message:
      "Name, valid email, password (at least 8 characters), and role are required.",
  });
}

// Validate email format
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(email.trim())) {
  return res.status(400).json({
    success: false,
    message: "Please provide a valid email address.",
  });
}

// Register the user
const user = await registerUser({
  name: name.trim(),
  email: email.trim().toLowerCase(),
  phone: typeof phone === "string" ? phone.trim() : undefined,
  password,
  role_name: role_name.trim(),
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
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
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

    // Authenticate the user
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
