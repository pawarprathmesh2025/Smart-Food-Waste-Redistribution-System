
import test from "node:test";
import assert from "node:assert/strict";

import {
  fetchMatchingRecommendations,
} from "./matchingController.js";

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

test("rejects an invalid listing ID", async () => {
  const req = {
    params: { listingId: "invalid" },
    user: { userId: 5, role: "DONOR" },
    query: {},
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Invalid listing ID.");
});

test("rejects matching requests without authentication", async () => {
  const req = {
    params: { listingId: "40" },
    user: undefined,
    query: {},
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

test("rejects matching requests with an invalid user ID", async () => {
  const req = {
    params: { listingId: "40" },
    user: { userId: "5", role: "DONOR" },
    query: {},
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

test("rejects a non-numeric recommendation limit", async () => {
  const req = {
    params: { listingId: "40" },
    user: { userId: 5, role: "DONOR" },
    query: { limit: "abc" },
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.match(res.body.message, /limit/i);
});

test("rejects a recommendation limit above 100", async () => {
  const req = {
    params: { listingId: "40" },
    user: { userId: 5, role: "DONOR" },
    query: { limit: "101" },
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test("rejects a zero recommendation limit", async () => {
  const req = {
    params: { listingId: "40" },
    user: { userId: 5, role: "DONOR" },
    query: { limit: "0" },
  };

  const res = createMockResponse();

  await fetchMatchingRecommendations(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});
