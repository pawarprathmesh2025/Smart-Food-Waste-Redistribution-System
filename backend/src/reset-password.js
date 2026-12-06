
import pool from "./config/db.js";
import bcrypt from "bcrypt";

const email = "admin.demo@example.com";
const newPassword = "password";

try {
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  const [result] = await pool.query(
    "UPDATE users SET password_hash = ? WHERE email = ?",
    [hashedPassword, email]
  );

  if (result.affectedRows > 0) {
    console.log("Password updated successfully!");
  } else {
    console.log("User not found!");
  }

} catch (error) {
  console.error(error.message);
} finally {
  await pool.end();
}
