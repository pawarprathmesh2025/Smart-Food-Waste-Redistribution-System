
import pool from "./db.js";

async function testDatabase() {
  try {
    const [rows] = await pool.query("SELECT DATABASE() AS db");

    console.log("MySQL connected successfully!");
    console.log("Connected database:", rows[0].db);

    const [tables] = await pool.query("SHOW TABLES");

    console.log("Available tables:");
    console.table(tables);

  } catch (error) {
    console.error("MySQL connection failed:", error.message);
  } finally {
    await pool.end();
  }
}

testDatabase();
