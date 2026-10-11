import { expireStaleListings } from "./listingExpiryService.js";

const DEFAULT_INTERVAL_MS = 60_000;

export function startListingExpiryScheduler({
  intervalMs = DEFAULT_INTERVAL_MS,
} = {}) {
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000) {
    throw new Error("Expiry scheduler interval must be at least 1000 ms.");
  }

  let isRunning = false;

  async function runExpiryCheck() {
    // Prevent another check from starting while one is in progress.
    if (isRunning) {
      return;
    }

    isRunning = true;

    try {
      const result = await expireStaleListings({ dryRun: false });

      if (
        result.expiredListingIds.length > 0 ||
        result.skippedListings.length > 0
      ) {
        console.info("[Listing Expiry] Check completed:", {
          candidatesFound: result.candidatesFound,
          expiredListingIds: result.expiredListingIds,
          skippedListings: result.skippedListings,
        });
      }
    } catch (error) {
      console.error("[Listing Expiry] Check failed:", error.message);
    } finally {
      isRunning = false;
    }
  }

  // Run once when the scheduler starts.
  void runExpiryCheck();

  // Repeat every minute.
  const timer = setInterval(() => {
    void runExpiryCheck();
  }, intervalMs);

  return () => clearInterval(timer);
}