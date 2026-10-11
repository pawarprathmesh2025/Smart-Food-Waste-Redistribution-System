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

    // Stop scheduling new checks and wait for an active check.
    const schedulerStopped = stopExpiryScheduler();

    // Stop accepting new HTTP connections and allow active requests to finish.
    server.close(async (error) => {
      if (error) {
        console.error("Error closing HTTP server:", error.message);
        process.exitCode = 1;
      } else {
        console.log("HTTP server closed.");
      }

      try {
        // The database pool must remain open until expiry work is finished.
        await schedulerStopped;
        console.log("Listing expiry scheduler stopped.");
      } catch (schedulerError) {
        console.error(
          "Error stopping listing expiry scheduler:",
          schedulerError.message
        );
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