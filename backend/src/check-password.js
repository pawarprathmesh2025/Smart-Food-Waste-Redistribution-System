
import pool from "./config/db.js";
import bcrypt from "bcrypt";

const email = "admin.demo@example.com";
const password = "password";

try {
  const [users] = await pool.query(
    "SELECT password_hash FROM users WHERE email = ?",
    [email]
  );

  if (users.length === 0) {
    console.log("User not found");
  } else {
    const valid = await bcrypt.compare(
      password,
      users[0].password_hash
    );

    console.log(
      valid
        ? "Password is correct"
        : "Password does not match"
    );
  }
} catch (error) {
  console.error(error.message);
} finally {
  await pool.end();
}
