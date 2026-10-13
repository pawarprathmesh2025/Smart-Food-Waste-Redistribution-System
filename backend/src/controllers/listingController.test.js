
import test from "node:test";
import assert from "node:assert/strict";

import { createFoodListing } from "./listingController.js";

function createMockResponse() {
  return {
    statusCode: null,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("rejects listing creation when authentication is missing", async () => {
  const req = {
    body: {},
    user: undefined,
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

test("rejects listing creation when the user ID is invalid", async () => {
  const req = {
    body: {},
    user: {
      userId: "2",
      role: "DONOR",
    },
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

test("rejects listing creation when the authenticated user is not a donor", async () => {
  const req = {
    body: {},
    user: {
      userId: 2,
      role: "RECIPIENT",
    },
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /donors/i);
});

test("rejects a non-object listing request body", async () => {
  const req = {
    user: { userId: 2, role: "DONOR" },
    body: null,
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Listing validation failed.");
  assert.deepEqual(res.body.errors, [
    "Request body must be a JSON object.",
  ]);
});

test("rejects a listing with zero quantity", async () => {
  const req = {
    user: { userId: 2, role: "DONOR" },
    body: {
      foodItemId: 1,
      quantity: 0,
      unit: "meals",
      availableFrom: "2099-12-01T10:00:00Z",
      safeUntil: "2099-12-01T12:00:00Z",
    },
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(
    res.body.errors.includes("Quantity must be greater than zero.")
  );
});

test("rejects a listing whose safety deadline precedes availability", async () => {
  const req = {
    user: { userId: 2, role: "DONOR" },
    body: {
      foodItemId: 1,
      quantity: 2,
      unit: "meals",
      availableFrom: "2099-12-01T12:00:00Z",
      safeUntil: "2099-12-01T10:00:00Z",
    },
  };

  const res = createMockResponse();

  await createFoodListing(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(
    res.body.errors.includes(
      "safeUntil must be later than availableFrom."
    )
  );
});
