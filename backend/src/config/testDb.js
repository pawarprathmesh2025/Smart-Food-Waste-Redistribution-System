import pool from "./db.js";

try {
  const connection = await pool.getConnection();

  console.log("✅ MySQL database connected successfully");

  connection.release();
  await pool.end();
} catch (error) {
  console.error("❌ MySQL database connection failed");
  console.error(error.message);

  process.exit(1);
}