
import test from "node:test";
import assert from "node:assert/strict";

import { startListingExpiryScheduler } from "./listingExpiryScheduler.js";

function createDeferred() {
  let resolve;

  const promise = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

test("rejects scheduler intervals shorter than 1000 ms", () => {
  assert.throws(
    () => startListingExpiryScheduler({ intervalMs: 999 }),
    /Expiry scheduler interval must be at least 1000 ms/
  );
});

test("starts immediately, prevents overlapping checks, and waits on shutdown", async () => {
  const firstRunStarted = createDeferred();
  const releaseFirstRun = createDeferred();

  let runCount = 0;
  let activeRuns = 0;
  let maxConcurrentRuns = 0;
  let scheduledCallback;
  let configuredInterval;
  const clearedTimers = [];

  const stopScheduler = startListingExpiryScheduler({
    intervalMs: 1000,

    expireListings: async () => {
      runCount++;
      activeRuns++;
      maxConcurrentRuns = Math.max(maxConcurrentRuns, activeRuns);

      try {
        if (runCount === 1) {
          firstRunStarted.resolve();
          await releaseFirstRun.promise;
        }

        return {
          candidatesFound: 0,
          expiredListingIds: [],
          skippedListings: [],
        };
      } finally {
        activeRuns--;
      }
    },

    setIntervalFn: (callback, intervalMs) => {
      scheduledCallback = callback;
      configuredInterval = intervalMs;
      return "fake-timer";
    },

    clearIntervalFn: (timer) => {
      clearedTimers.push(timer);
    },
  });

  // The scheduler should perform its first check at startup.
  await firstRunStarted.promise;
  assert.equal(runCount, 1);
  assert.equal(configuredInterval, 1000);

  // A timer tick must not start a second overlapping check.
  scheduledCallback();
  assert.equal(runCount, 1);

  // Shutdown must wait for the active check to finish.
  let stopFinished = false;

  const stopping = stopScheduler().then(() => {
    stopFinished = true;
  });

  await Promise.resolve();
  assert.equal(stopFinished, false);

  releaseFirstRun.resolve();
  await stopping;

  assert.equal(stopFinished, true);
  assert.equal(maxConcurrentRuns, 1);
  assert.deepEqual(clearedTimers, ["fake-timer"]);

  // Even a previously captured timer callback must not restart work.
  scheduledCallback();
  assert.equal(runCount, 1);
});
