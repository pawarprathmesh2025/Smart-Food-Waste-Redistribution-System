import "dotenv/config";
import app from "./app.js";
import pool from "./config/db.js";
import { startListingExpiryScheduler } from "./services/listingExpiryScheduler.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);

  // Start automatic food-listing expiry maintenance.
  const stopExpiryScheduler = startListingExpiryScheduler();

  let isShuttingDown = false;

  async function shutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`${signal} received. Shutting down gracefully...`);

    // Stop scheduled checks before closing the database pool.
    stopExpiryScheduler();

    server.close(async (error) => {
      if (error) {
        console.error("Error closing server:", error.message);
        process.exitCode = 1;
      }

      try {
        await pool.end();
        console.log("MySQL connection pool closed.");
      } catch (dbError) {
        console.error("Error closing MySQL pool:", dbError.message);
        process.exitCode = 1;
      }
    });
  }

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
});