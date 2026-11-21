
import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAssignmentPayload,
} from "./deliveryValidator.js";

const validPayload = {
  pickup_request_id: 5,
  volunteer_id: 1,
};

// 1. Accept valid assignment data.
test("accepts a valid delivery assignment payload", () => {
  const result = validateAssignmentPayload(validPayload);

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);

  assert.deepEqual(result.data, {
    pickupRequestId: 5,
    volunteerId: 1,
  });
});

// 2. Reject null, arrays and non-object bodies.
test("rejects invalid request body types", () => {
  for (const payload of [null, undefined, [], "delivery", 10]) {
    const result = validateAssignmentPayload(payload);

    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
    assert.equal(result.data, null);
  }
});

// 3. Reject missing or invalid pickup request IDs.
test("rejects missing or invalid pickup request IDs", () => {
  const invalidIds = [
    undefined,
    null,
    0,
    -1,
    1.5,
    "5",
    2147483648,
  ];

  for (const pickupRequestId of invalidIds) {
    const result = validateAssignmentPayload({
      ...validPayload,
      pickup_request_id: pickupRequestId,
    });

    assert.equal(
      result.valid,
      false,
      `Pickup request ID: ${pickupRequestId}`
    );

    assert.ok(
      result.errors.some((error) =>
        error.includes("pickup_request_id")
      )
    );
  }
});

// 4. Reject missing or invalid volunteer IDs.
test("rejects missing or invalid volunteer IDs", () => {
  const invalidIds = [
    undefined,
    null,
    0,
    -1,
    1.5,
    "1",
    2147483648,
  ];

  for (const volunteerId of invalidIds) {
    const result = validateAssignmentPayload({
      ...validPayload,
      volunteer_id: volunteerId,
    });

    assert.equal(
      result.valid,
      false,
      `Volunteer ID: ${volunteerId}`
    );

    assert.ok(
      result.errors.some((error) =>
        error.includes("volunteer_id")
      )
    );
  }
});

// 5. Reject both IDs when they are invalid.
test("rejects an assignment with both IDs missing", () => {
  const result = validateAssignmentPayload({});

  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 2);
  assert.equal(result.data, null);
});

// 6. Reject IDs that exceed MySQL INT limits.
test("rejects IDs exceeding the database INT limit", () => {
  const result = validateAssignmentPayload({
    pickup_request_id: Number.MAX_SAFE_INTEGER,
    volunteer_id: 1,
  });

  assert.equal(result.valid, false);
  assert.ok(
    result.errors.some((error) =>
      error.includes("pickup_request_id")
    )
  );
});

// 7. Accept maximum supported positive IDs.
test("accepts maximum positive MySQL INT IDs", () => {
  const result = validateAssignmentPayload({
    pickup_request_id: 2147483647,
    volunteer_id: 2147483647,
  });

  assert.equal(result.valid, true);

  assert.deepEqual(result.data, {
    pickupRequestId: 2147483647,
    volunteerId: 2147483647,
  });
});
