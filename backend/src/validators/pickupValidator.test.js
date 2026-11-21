
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateCreatePickupPayload,
} from "./pickupValidator.js";

function getFutureDateTime() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function getMySQLDateTime(isoDateTime) {
  return isoDateTime.replace("T", " ");
}

const validPayload = () => ({
  listingId: 7,
  requirementId: 1,
  requestedQuantity: 1.5,
  scheduledPickupAt: getFutureDateTime(),
});

test("accepts a valid pickup request payload", () => {
  const payload = validPayload();
  const result = validateCreatePickupPayload(payload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.data.listingId, 7);
  assert.equal(result.data.requirementId, 1);
  assert.equal(result.data.requestedQuantity, 1.5);
  assert.equal(
    result.data.scheduledPickupAt,
    getMySQLDateTime(payload.scheduledPickupAt)
  );
});

test("accepts a pickup request without a scheduled pickup time", () => {
  const payload = validPayload();
  delete payload.scheduledPickupAt;

  const result = validateCreatePickupPayload(payload);

  assert.equal(result.valid, true);
  assert.equal(result.data.scheduledPickupAt, null);
});

test("accepts a null or empty optional pickup time", () => {
  for (const scheduledPickupAt of [null, ""]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      scheduledPickupAt,
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.scheduledPickupAt, null);
  }
});

test("rejects a non-object or array request body", () => {
  for (const payload of [null, [], "invalid"]) {
    const result = validateCreatePickupPayload(payload);

    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.equal(result.data, null);
  }
});

test("rejects missing, zero, negative or invalid listing IDs", () => {
  for (const listingId of [undefined, 0, -1, "abc", 1.5]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      listingId,
    });

    assert.equal(result.valid, false);
    assert.ok(
      result.errors.some((error) =>
        error.includes("listingId")
      )
    );
  }
});

test("rejects missing, zero, negative or invalid requirement IDs", () => {
  for (const requirementId of [
    undefined,
    0,
    -1,
    "abc",
    1.5,
  ]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      requirementId,
    });

    assert.equal(result.valid, false);
    assert.ok(
      result.errors.some((error) =>
        error.includes("requirementId")
      )
    );
  }
});

test("accepts valid positive pickup quantities", () => {
  for (const requestedQuantity of [
    0.01,
    1,
    25.5,
    99999999.99,
  ]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      requestedQuantity,
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.requestedQuantity, requestedQuantity);
  }
});

test("rejects invalid pickup quantities", () => {
  for (const requestedQuantity of [
    undefined,
    null,
    0,
    -1,
    "abc",
    Infinity,
    1.234,
    100000000,
  ]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      requestedQuantity,
    });

    assert.equal(result.valid, false);
    assert.ok(
      result.errors.some((error) =>
        error.includes("requestedQuantity")
      )
    );
  }
});

test("rejects impossible calendar dates", () => {
  for (const scheduledPickupAt of [
    "2099-02-30T10:30",
    "2099-13-01T10:30",
    "2099-04-31T10:30",
    "2099-01-01T25:00",
    "2099-01-01T10:70",
    "2099-01-01T10:30:70",
  ]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      scheduledPickupAt,
    });

    assert.equal(result.valid, false);
    assert.ok(
      result.errors.some((error) =>
        error.includes("scheduledPickupAt")
      )
    );
  }
});

test("rejects malformed pickup date-time formats", () => {
  for (const scheduledPickupAt of [
    "2026-12-01",
    "01-12-2026 10:30",
    "tomorrow",
    12345,
  ]) {
    const result = validateCreatePickupPayload({
      ...validPayload(),
      scheduledPickupAt,
    });

    assert.equal(result.valid, false);
  }
});

test("rejects pickup times in the past", () => {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, "0");

  const pastDateTime =
    `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}T` +
    `${pad(yesterday.getHours())}:${pad(yesterday.getMinutes())}`;

  const result = validateCreatePickupPayload({
    ...validPayload(),
    scheduledPickupAt: pastDateTime,
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("must be in the future")
    )
  );
});

test("normalizes a valid MySQL-style date-time", () => {
  const scheduledPickupAt =
    getFutureDateTime().replace("T", " ");

  const result = validateCreatePickupPayload({
    ...validPayload(),
    scheduledPickupAt,
  });

  assert.equal(result.valid, true);
  assert.equal(
    result.data.scheduledPickupAt,
    scheduledPickupAt
  );
});
