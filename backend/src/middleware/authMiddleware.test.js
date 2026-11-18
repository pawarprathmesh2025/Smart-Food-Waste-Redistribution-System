
import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import {
  authenticateToken,
  authorizeRoles,
} from "./authMiddleware.js";

const TEST_SECRET = "test-jwt-secret-for-middleware-tests";
process.env.JWT_SECRET = TEST_SECRET;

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

function createRequest(token) {
  return {
    headers: token
      ? { authorization: `Bearer ${token}` }
      : {},
  };
}

test("rejects authentication when token is missing", () => {
  const req = createRequest();
  const res = createMockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
});

test("rejects malformed authorization headers", () => {
  const req = {
    headers: {
      authorization: "InvalidToken",
    },
  };

  const res = createMockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("rejects an invalid JWT", () => {
  const req = createRequest("invalid.jwt.token");
  const res = createMockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(nextCalled, false);
});

test("maps Mansi's JWT fields to the listing module's user fields", () => {
  const token = jwt.sign(
    {
      user_id: 12,
      role_name: "DONOR",
    },
    TEST_SECRET
  );

  const req = createRequest(token);
  const res = createMockResponse();
  let nextCalled = false;

  authenticateToken(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);

  assert.equal(req.user.user_id, 12);
  assert.equal(req.user.role_name, "DONOR");

  assert.equal(req.user.userId, 12);
  assert.equal(req.user.role, "DONOR");
});

test("normalizes mixed-case JWT role names", () => {
  const token = jwt.sign(
    {
      user_id: 15,
      role_name: "Donor",
    },
    TEST_SECRET
  );

  const req = createRequest(token);
  const res = createMockResponse();

  authenticateToken(req, res, () => {});

  assert.equal(req.user.userId, 15);
  assert.equal(req.user.role, "DONOR");
});

test("allows a user with an authorized role", () => {
  const req = {
    user: {
      userId: 12,
      role: "DONOR",
    },
  };

  const res = createMockResponse();
  let nextCalled = false;

  authorizeRoles("DONOR")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
});

test("normalizes capitalization during role authorization", () => {
  const req = {
    user: {
      userId: 12,
      role: "DONOR",
    },
  };

  const res = createMockResponse();
  let nextCalled = false;

  authorizeRoles("Donor")(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test("rejects a user with an unauthorized role", () => {
  const req = {
    user: {
      userId: 12,
      role: "RECIPIENT",
    },
  };

  const res = createMockResponse();

  authorizeRoles("DONOR")(req, res, () => {});

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
});

test("rejects role authorization when user is missing", () => {
  const req = {};
  const res = createMockResponse();

  authorizeRoles("DONOR")(req, res, () => {});

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});
