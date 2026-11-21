
import test from "node:test";
import assert from "node:assert/strict";

import {
  addPickupRequest,
  fetchPickupRequestById,
  fetchMyPickupRequests,
  removePickupRequest,
} from "./pickupController.js";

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

function getFutureDateTime() {
  const date = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, "0");

  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

const validPayload = () => ({
  listingId: 7,
  requirementId: 10,
  requestedQuantity: 2,
  scheduledPickupAt: getFutureDateTime(),
});

test("rejects pickup creation when authentication is missing", async () => {
  const req = {
    body: validPayload(),
    user: undefined,
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

test("rejects pickup creation when the user ID is invalid", async () => {
  const req = {
    body: validPayload(),
    user: {
      userId: "7",
      role: "RECIPIENT",
    },
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

test("rejects a non-object pickup request body", async () => {
  const req = {
    user: {
      userId: 7,
      role: "RECIPIENT",
    },
    body: null,
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Pickup request validation failed."
  );

  assert.deepEqual(res.body.errors, [
    "Request body must be a JSON object.",
  ]);
});

test("rejects pickup creation without a listing ID", async () => {
  const payload = validPayload();
  delete payload.listingId;

  const req = {
    user: { userId: 7, role: "RECIPIENT" },
    body: payload,
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.ok(
    res.body.errors.some((error) =>
      error.includes("listingId")
    )
  );
});

test("rejects pickup creation without a requirement ID", async () => {
  const payload = validPayload();
  delete payload.requirementId;

  const req = {
    user: { userId: 7, role: "RECIPIENT" },
    body: payload,
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.ok(
    res.body.errors.some((error) =>
      error.includes("requirementId")
    )
  );
});

test("rejects pickup creation with zero requested quantity", async () => {
  const req = {
    user: { userId: 7, role: "RECIPIENT" },
    body: {
      ...validPayload(),
      requestedQuantity: 0,
    },
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(
    res.body.errors.some((error) =>
      error.includes("requestedQuantity")
    )
  );
});

test("rejects pickup creation with an invalid scheduled time", async () => {
  const req = {
    user: { userId: 7, role: "RECIPIENT" },
    body: {
      ...validPayload(),
      scheduledPickupAt: "2099-02-30T10:30",
    },
  };

  const res = createMockResponse();

  await addPickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.ok(
    res.body.errors.some((error) =>
      error.includes("scheduledPickupAt")
    )
  );
});

test("rejects pickup details when the request ID is invalid", async () => {
  const req = {
    params: { id: "invalid" },
    user: { userId: 7, role: "RECIPIENT" },
  };

  const res = createMockResponse();

  await fetchPickupRequestById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid pickup request ID."
  );
});

test("rejects pickup listing when authentication is missing", async () => {
  const req = {
    user: undefined,
  };

  const res = createMockResponse();

  await fetchMyPickupRequests(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

test("rejects pickup listing when the user ID is invalid", async () => {
  const req = {
    user: {
      userId: "7",
      role: "RECIPIENT",
    },
  };

  const res = createMockResponse();

  await fetchMyPickupRequests(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

test("rejects cancellation when the pickup request ID is invalid", async () => {
  const req = {
    params: { id: "abc" },
    user: { userId: 7, role: "RECIPIENT" },
  };

  const res = createMockResponse();

  await removePickupRequest(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid pickup request ID."
  );
});

test("rejects cancellation when authentication is missing", async () => {
  const req = {
    params: { id: "51" },
    user: undefined,
  };

  const res = createMockResponse();

  await removePickupRequest(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});
