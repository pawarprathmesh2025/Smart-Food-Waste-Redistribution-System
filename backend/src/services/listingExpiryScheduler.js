
import { expireStaleListings } from "./listingExpiryService.js";

const DEFAULT_INTERVAL_MS = 60_000;

export function startListingExpiryScheduler({
  intervalMs = DEFAULT_INTERVAL_MS,
  expireListings = expireStaleListings,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
} = {}) {
  if (!Number.isSafeInteger(intervalMs) || intervalMs < 1000) {
    throw new Error("Expiry scheduler interval must be at least 1000 ms.");
  }

  let stopped = false;
  let inFlightRun = null;

  function runExpiryCheck() {
    // Do not start work after shutdown or overlap another check.
    if (stopped) {
      return Promise.resolve();
    }

    if (inFlightRun) {
      return inFlightRun;
    }

    const runPromise = Promise.resolve()
      .then(() => expireListings({ dryRun: false }))
      .then((result) => {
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
      })
      .catch((error) => {
        const details =
          error instanceof Error
            ? error.stack ?? error.message
            : String(error);

        console.error("[Listing Expiry] Check failed:", details);
      })
      .finally(() => {
        if (inFlightRun === runPromise) {
          inFlightRun = null;
        }
      });

    inFlightRun = runPromise;
    return runPromise;
  }

  // Run once at startup.
  void runExpiryCheck();

  // Repeat at the configured interval.
  const timer = setIntervalFn(() => {
    void runExpiryCheck();
  }, intervalMs);

  // Stop scheduling new work and wait for the active check to finish.
  return async function stopListingExpiryScheduler() {
    stopped = true;
    clearIntervalFn(timer);

    if (inFlightRun) {
      await inFlightRun;
    }
  };
}
