
import test from "node:test";
import assert from "node:assert/strict";

import {
  fetchMyDeliveryAssignments,
  fetchDeliveryAssignmentById,
  assignDelivery,
  beginPickup,
  confirmFoodPickup,
  markDeliveryCompleted,
  reportDeliveryFailure,
  cancelAssignment,
} from "./deliveryController.js";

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

const volunteerUser = {
  userId: 10,
  role: "VOLUNTEER",
};

// 1. Reject own delivery assignments without authentication.
test("rejects own delivery assignments when authentication is missing", async () => {
  const req = {
    user: undefined,
  };

  const res = createMockResponse();

  await fetchMyDeliveryAssignments(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Authenticated volunteer access is required."
  );
});

// 2. Only volunteers can access their own assignment list.
test("rejects own delivery assignments for non-volunteer roles", async () => {
  const req = {
    user: {
      userId: 1,
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await fetchMyDeliveryAssignments(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 3. Reject invalid authenticated volunteer user IDs.
test("rejects own delivery assignments when the user ID is invalid", async () => {
  const req = {
    user: {
      userId: "10",
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await fetchMyDeliveryAssignments(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 4. Reject invalid assignment IDs when fetching assignment details.
test("rejects delivery assignment details when the ID is invalid", async () => {
  const req = {
    params: {
      id: "invalid",
    },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await fetchDeliveryAssignmentById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid delivery assignment ID."
  );
});

// 5. Reject assignment IDs exceeding the MySQL INT limit.
test("rejects delivery assignment IDs exceeding the database limit", async () => {
  const req = {
    params: {
      id: "2147483648",
    },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await fetchDeliveryAssignmentById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

// 6. Reject non-object assignment request bodies.
test("rejects delivery assignment when the request body is invalid", async () => {
  const invalidBodies = [
    undefined,
    null,
    [],
    "invalid",
  ];

  for (const body of invalidBodies) {
    const req = {
      body,
    };

    const res = createMockResponse();

    await assignDelivery(req, res);

    assert.equal(
      res.statusCode,
      400,
      `Invalid body: ${String(body)}`
    );

    assert.equal(res.body.success, false);
    assert.equal(
      res.body.message,
      "Delivery assignment validation failed."
    );
  }
});

// 7. Reject assignment requests without a pickup request ID.
test("rejects delivery assignment when pickup request ID is missing", async () => {
  const req = {
    body: {
      volunteer_id: 1,
    },
  };

  const res = createMockResponse();

  await assignDelivery(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.length > 0);
});

// 8. Reject assignment requests without a volunteer ID.
test("rejects delivery assignment when volunteer ID is missing", async () => {
  const req = {
    body: {
      pickup_request_id: 1,
    },
  };

  const res = createMockResponse();

  await assignDelivery(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.ok(res.body.errors.length > 0);
});

// 9. Reject invalid assignment payload IDs.
test("rejects invalid pickup request and volunteer IDs", async () => {
  const invalidPayloads = [
    {
      pickup_request_id: 0,
      volunteer_id: 1,
    },
    {
      pickup_request_id: 1,
      volunteer_id: -1,
    },
    {
      pickup_request_id: "1",
      volunteer_id: 1,
    },
    {
      pickup_request_id: 1,
      volunteer_id: 1.5,
    },
    {
      pickup_request_id: 2147483648,
      volunteer_id: 1,
    },
  ];

  for (const body of invalidPayloads) {
    const req = { body };
    const res = createMockResponse();

    await assignDelivery(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.errors.length > 0);
  }
});

// 10. Reject pickup start when the assignment ID is invalid.
test("rejects pickup start when the assignment ID is invalid", async () => {
  const req = {
    params: {
      id: "abc",
    },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await beginPickup(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid delivery assignment ID."
  );
});

// 11. Reject pickup start without volunteer authentication.
test("rejects pickup start when authentication is missing", async () => {
  const req = {
    params: {
      id: "1",
    },
    user: undefined,
  };

  const res = createMockResponse();

  await beginPickup(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 12. Reject pickup start for non-volunteer roles.
test("rejects pickup start for a non-volunteer user", async () => {
  const req = {
    params: {
      id: "1",
    },
    user: {
      userId: 1,
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await beginPickup(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 13. Reject food collection confirmation with an invalid ID.
test("rejects food collection when the assignment ID is invalid", async () => {
  const req = {
    params: {
      id: "invalid",
    },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await confirmFoodPickup(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid delivery assignment ID."
  );
});

// 14. Reject food collection confirmation without authentication.
test("rejects food collection confirmation without authentication", async () => {
  const req = {
    params: {
      id: "1",
    },
    user: undefined,
  };

  const res = createMockResponse();

  await confirmFoodPickup(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 15. Reject delivery completion with an invalid assignment ID.
test("rejects delivery completion when the assignment ID is invalid", async () => {
  const req = {
    params: {
      id: "abc",
    },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await markDeliveryCompleted(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid delivery assignment ID."
  );
});

// 16. Reject delivery completion without authentication.
test("rejects delivery completion when authentication is missing", async () => {
  const req = {
    params: {
      id: "1",
    },
    user: undefined,
  };

  const res = createMockResponse();

  await markDeliveryCompleted(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 17. Reject delivery completion for non-volunteer roles.
test("rejects delivery completion for a non-volunteer user", async () => {
  const req = {
    params: {
      id: "1",
    },
    user: {
      userId: 1,
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await markDeliveryCompleted(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 18. Reject failure reports with an invalid assignment ID.
test("rejects volunteer failure reports with an invalid assignment ID", async () => {
  const req = {
    params: { id: "invalid" },
    body: { reason: "Vehicle breakdown" },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await reportDeliveryFailure(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Invalid delivery assignment ID.");
});

// 19. Require volunteer authentication for failure reports.
test("rejects volunteer failure reports without authentication", async () => {
  const req = {
    params: { id: "8" },
    body: { reason: "Vehicle breakdown" },
    user: undefined,
  };

  const res = createMockResponse();

  await reportDeliveryFailure(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 20. Only volunteers can report their own delivery failures.
test("rejects delivery failure reports from non-volunteer roles", async () => {
  const req = {
    params: { id: "8" },
    body: { reason: "Vehicle breakdown" },
    user: {
      userId: 1,
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await reportDeliveryFailure(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 21. Validate volunteer failure reasons.
test("rejects invalid volunteer failure reasons", async () => {
  const invalidReasons = [
    undefined,
    null,
    "",
    "Bad",
    "   ",
    123,
    [],
    "A".repeat(256),
  ];

  for (const reason of invalidReasons) {
    const req = {
      params: { id: "8" },
      body: { reason },
      user: volunteerUser,
    };

    const res = createMockResponse();

    await reportDeliveryFailure(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.equal(
      res.body.message,
      "Resolution reason must contain between 5 and 255 characters."
    );
  }
});

// 22. Reject cancellation requests with invalid assignment IDs.
test("rejects ADMIN cancellation with an invalid assignment ID", async () => {
  const req = {
    params: { id: "abc" },
    body: { reason: "Administrative cancellation" },
    user: {
      userId: 1,
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await cancelAssignment(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

// 23. Only ADMIN can cancel delivery assignments.
test("rejects delivery assignment cancellation from non-admin roles", async () => {
  const req = {
    params: { id: "8" },
    body: { reason: "Administrative cancellation" },
    user: volunteerUser,
  };

  const res = createMockResponse();

  await cancelAssignment(req, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Administrator access is required."
  );
});

// 24. Reject ADMIN requests with invalid user IDs.
test("rejects ADMIN cancellation when the authenticated user ID is invalid", async () => {
  const req = {
    params: { id: "8" },
    body: { reason: "Administrative cancellation" },
    user: {
      userId: "1",
      role: "ADMIN",
    },
  };

  const res = createMockResponse();

  await cancelAssignment(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 25. Validate ADMIN cancellation reasons.
test("rejects invalid ADMIN cancellation reasons", async () => {
  const invalidReasons = [
    undefined,
    null,
    "",
    "Bad",
    "   ",
    123,
    [],
    "A".repeat(256),
  ];

  for (const reason of invalidReasons) {
    const req = {
      params: { id: "8" },
      body: { reason },
      user: {
        userId: 1,
        role: "ADMIN",
      },
    };

    const res = createMockResponse();

    await cancelAssignment(req, res);

    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.equal(
      res.body.message,
      "Resolution reason must contain between 5 and 255 characters."
    );
  }
});
