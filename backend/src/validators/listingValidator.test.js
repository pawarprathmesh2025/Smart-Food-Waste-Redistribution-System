import test from "node:test";
import assert from "node:assert/strict";

import {
  validateCreateListingPayload,
} from "./listingValidator.js";

const validPayload = {
  foodItemId: 1,
  quantity: 25,
  unit: "meals",
  preparedAt: "2030-01-01T10:00:00",
  availableFrom: "2030-01-01T10:30:00",
  safeUntil: "2030-01-01T14:00:00",
};

test("accepts a valid food listing", () => {
  const result = validateCreateListingPayload(validPayload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.data.foodItemId, 1);
  assert.equal(result.data.quantity, 25);
  assert.equal(result.data.unit, "meals");
});

test("rejects a zero quantity", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    quantity: 0,
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.includes("Quantity must be greater than zero.")
  );
});

test("rejects a negative quantity", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    quantity: -5,
  });

  assert.equal(result.valid, false);
});

test("rejects an invalid food item ID", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    foodItemId: 0,
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.includes("foodItemId must be a positive integer.")
  );
});

test("rejects a safety deadline before availability", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    availableFrom: "2030-01-01T14:00:00",
    safeUntil: "2030-01-01T10:00:00",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.includes(
      "safeUntil must be later than availableFrom."
    )
  );
});

test("rejects a safety deadline in the past", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    availableFrom: "2020-01-01T10:00:00",
    safeUntil: "2020-01-01T14:00:00",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.includes("safeUntil must be in the future.")
  );
});

test("rejects a unit longer than 20 characters", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    unit: "this-unit-name-is-too-long",
  });

  assert.equal(result.valid, false);
});

test("rejects a malformed preparation time", () => {
  const result = validateCreateListingPayload({
    ...validPayload,
    preparedAt: "not-a-date",
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.includes(
      "preparedAt must be a valid date and time."
    )
  );
});