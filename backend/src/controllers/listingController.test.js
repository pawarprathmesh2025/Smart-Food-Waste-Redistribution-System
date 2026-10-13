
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
