import test from "node:test";
import assert from "node:assert/strict";

import { assessExpirySafety } from "./listingExpiryService.js";

test("allows expiry when no pickup or delivery exists", () => {
  const result = assessExpirySafety();

  assert.equal(result.canExpire, true);
  assert.equal(result.reason, null);
});

test("allows expiry for pending, unstarted workflows", () => {
  const result = assessExpirySafety({
    requests: [
      { status: "PENDING" },
      { status: "ASSIGNED" },
    ],
    assignments: [
      {
        status: "ASSIGNED",
        pickup_started_at: null,
        picked_up_at: null,
        delivered_at: null,
      },
    ],
  });

  assert.equal(result.canExpire, true);
});

test("blocks expiry when a pickup is completed", () => {
  const result = assessExpirySafety({
    requests: [{ status: "PICKED_UP" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when a pickup request is delivered", () => {
  const result = assessExpirySafety({
    requests: [{ status: "DELIVERED" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when delivery is in transit", () => {
  const result = assessExpirySafety({
    assignments: [{ status: "IN_TRANSIT" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when delivery is completed", () => {
  const result = assessExpirySafety({
    assignments: [{ status: "DELIVERED" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when pickup has started", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        pickup_started_at: "2026-10-10 10:00:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when food has been picked up", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        picked_up_at: "2026-10-10 10:30:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when a delivery timestamp exists", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        delivered_at: "2026-10-10 11:00:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});