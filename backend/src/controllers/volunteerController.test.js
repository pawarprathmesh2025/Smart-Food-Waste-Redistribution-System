
import test from "node:test";
import assert from "node:assert/strict";

import {
  addVolunteer,
  fetchMyVolunteer,
  fetchVolunteerById,
  editVolunteer,
  reviewVolunteerVerification,
  changeVolunteerAvailability,
} from "./volunteerController.js";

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

const validPayload = {
  vehicle_type: "BIKE",
  location: {
    address: "FC Road",
    area: "Shivajinagar",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411005",
    latitude: 18.5204,
    longitude: 73.8567,
  },
};

// 1. Reject volunteer creation without authentication.
test("rejects volunteer creation when authentication is missing", async () => {
  const req = {
    body: validPayload,
    user: undefined,
  };

  const res = createMockResponse();

  await addVolunteer(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

// 2. Reject invalid authenticated user IDs.
test("rejects volunteer creation when the user ID is invalid", async () => {
  const req = {
    body: validPayload,
    user: {
      userId: "10",
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await addVolunteer(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 3. Reject invalid volunteer registration payloads.
test("rejects an invalid volunteer registration body", async () => {
  const req = {
    body: null,
    user: {
      userId: 10,
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await addVolunteer(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Volunteer validation failed."
  );

  assert.deepEqual(res.body.errors, [
    "Request body must be a JSON object.",
  ]);
});

// 4. Reject requests for the current volunteer profile without authentication.
test("rejects own volunteer profile requests without authentication", async () => {
  const req = {
    user: undefined,
  };

  const res = createMockResponse();

  await fetchMyVolunteer(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(res.body.message, "Authentication is required.");
});

// 5. Reject invalid authenticated user IDs when fetching own profile.
test("rejects own volunteer profile requests with an invalid user ID", async () => {
  const req = {
    user: {
      userId: "10",
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await fetchMyVolunteer(req, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
});

// 6. Reject invalid volunteer IDs when fetching individual profiles.
test("rejects volunteer details when the volunteer ID is invalid", async () => {
  const req = {
    params: {
      id: "invalid",
    },
    user: {
      userId: 10,
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await fetchVolunteerById(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid volunteer ID."
  );
});

// 7. Reject profile updates when the volunteer ID is invalid.
test("rejects volunteer updates when the volunteer ID is invalid", async () => {
  const req = {
    params: {
      id: "abc",
    },
    body: validPayload,
    user: {
      userId: 10,
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await editVolunteer(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid volunteer ID."
  );
});

// 8. Reject invalid profile update payloads.
test("rejects invalid volunteer profile update payloads", async () => {
  const req = {
    params: {
      id: "1",
    },
    body: null,
    user: {
      userId: 10,
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await editVolunteer(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Volunteer validation failed."
  );
});

// 9. Reject verification requests with invalid volunteer IDs.
test("rejects volunteer verification with an invalid ID", async () => {
  const req = {
    params: {
      id: "invalid",
    },
    body: {
      verification_status: "VERIFIED",
    },
  };

  const res = createMockResponse();

  await reviewVolunteerVerification(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid volunteer ID."
  );
});

// 10. Accept only VERIFIED or REJECTED verification decisions.
test("rejects unsupported volunteer verification statuses", async () => {
  const invalidStatuses = [
    undefined,
    null,
    "",
    "PENDING",
    "APPROVED",
    "INVALID",
  ];

  for (const verificationStatus of invalidStatuses) {
    const req = {
      params: {
        id: "1",
      },
      body: {
        verification_status: verificationStatus,
      },
    };

    const res = createMockResponse();

    await reviewVolunteerVerification(req, res);

    assert.equal(
      res.statusCode,
      400,
      `Verification status: ${verificationStatus}`
    );

    assert.equal(res.body.success, false);
  }
});

// 11. Reject availability updates with invalid volunteer IDs.
test("rejects volunteer availability updates with an invalid ID", async () => {
  const req = {
    params: {
      id: "abc",
    },
    body: {
      availability_status: "AVAILABLE",
    },
    user: {
      userId: 10,
      role: "VOLUNTEER",
    },
  };

  const res = createMockResponse();

  await changeVolunteerAvailability(req, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Invalid volunteer ID."
  );
});

// 12. Reject unsupported manual availability statuses.
test("rejects unsupported volunteer availability statuses", async () => {
  const invalidStatuses = [
    undefined,
    null,
    "",
    "BUSY",
    "WORKING",
    "INVALID",
  ];

  for (const availabilityStatus of invalidStatuses) {
    const req = {
      params: {
        id: "1",
      },
      body: {
        availability_status: availabilityStatus,
      },
      user: {
        userId: 10,
        role: "VOLUNTEER",
      },
    };

    const res = createMockResponse();

    await changeVolunteerAvailability(req, res);

    assert.equal(
      res.statusCode,
      400,
      `Availability status: ${availabilityStatus}`
    );

    assert.equal(res.body.success, false);
  }
});
