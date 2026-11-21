
import test from "node:test";
import assert from "node:assert/strict";

import {
  getAllVolunteers,
  getVolunteerById,
  getVolunteerByUserId,
  createVolunteer,
  updateVolunteer,
  updateVolunteerVerificationStatus,
  updateVolunteerAvailability,
} from "./volunteerService.js";

const volunteerDetails = {
  volunteer_id: 1,
  user_id: 10,
  location_id: 12,
  vehicle_type: "BIKE",
  availability_status: "OFFLINE",
  verification_status: "PENDING",
};

const validVolunteer = {
  userId: 10,
  vehicleType: "BIKE",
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

// Mock MySQL pool and transactional connection.
const createMockDb = ({
  connectionResults = [],
  detailRows = [],
} = {}) => {
  const calls = {
    connectionQueries: [],
    poolQueries: [],
    events: [],
  };

  let resultIndex = 0;

  const connection = {
    beginTransaction: async () => {
      calls.events.push("BEGIN");
    },

    execute: async (sql, params = []) => {
      calls.connectionQueries.push({ sql, params });

      if (resultIndex >= connectionResults.length) {
        throw new Error("Unexpected database query");
      }

      return connectionResults[resultIndex++];
    },

    commit: async () => {
      calls.events.push("COMMIT");
    },

    rollback: async () => {
      calls.events.push("ROLLBACK");
    },

    release: () => {
      calls.events.push("RELEASE");
    },
  };

  const dbPool = {
    getConnection: async () => connection,

    execute: async (sql, params = []) => {
      calls.poolQueries.push({ sql, params });
      return [detailRows, []];
    },
  };

  return { dbPool, calls };
};

// 1. Fetch all volunteer profiles.
test("fetches all volunteer profiles", async () => {
  const dbPool = {
    execute: async (sql) => {
      assert.match(sql, /FROM volunteers v/);
      return [[volunteerDetails], []];
    },
  };

  const result = await getAllVolunteers({ dbPool });

  assert.deepEqual(result, [volunteerDetails]);
});

// 2. Fetch volunteer by ID.
test("fetches a volunteer by ID", async () => {
  const dbPool = {
    execute: async (sql, params) => {
      assert.match(sql, /v\.volunteer_id = \?/);
      assert.deepEqual(params, [1]);
      return [[volunteerDetails], []];
    },
  };

  const result = await getVolunteerById(1, { dbPool });

  assert.deepEqual(result, volunteerDetails);
});

// 3. Return null for a missing volunteer.
test("returns null when volunteer ID does not exist", async () => {
  const dbPool = {
    execute: async () => [[], []],
  };

  const result = await getVolunteerById(999, { dbPool });

  assert.equal(result, null);
});

// 4. Fetch volunteer profile by authenticated user ID.
test("fetches a volunteer profile by user ID", async () => {
  const dbPool = {
    execute: async (sql, params) => {
      assert.match(sql, /v\.user_id = \?/);
      assert.deepEqual(params, [10]);
      return [[volunteerDetails], []];
    },
  };

  const result = await getVolunteerByUserId(10, { dbPool });

  assert.deepEqual(result, volunteerDetails);
});

// 5. Create volunteer profile and location transactionally.
test("creates a volunteer location and profile transactionally", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "ACTIVE",
        role_name: "VOLUNTEER",
      }], []],
      [[], []],
      [{ insertId: 12 }, []],
      [{ insertId: 1 }, []],
    ],
    detailRows: [volunteerDetails],
  });

  const result = await createVolunteer(
    validVolunteer,
    { dbPool }
  );

  assert.deepEqual(result, volunteerDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 4);

  assert.match(
    calls.connectionQueries[0].sql,
    /FROM users u/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /INSERT INTO locations/
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /INSERT INTO volunteers/
  );

  assert.doesNotMatch(
    calls.connectionQueries[3].sql,
    /availability_status|verification_status/
  );

  assert.deepEqual(
    calls.connectionQueries[3].params,
    [10, 12, "BIKE"]
  );
});

// 6. Reject a user with the wrong role.
test("rejects a user without the VOLUNTEER role", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "ACTIVE",
        role_name: "DONOR",
      }], []],
    ],
  });

  await assert.rejects(
    createVolunteer(validVolunteer, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
  assert.equal(calls.poolQueries.length, 0);
});

// 7. Reject an inactive volunteer account.
test("rejects volunteer profile creation for an inactive account", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "INACTIVE",
        role_name: "VOLUNTEER",
      }], []],
    ],
  });

  await assert.rejects(
    createVolunteer(validVolunteer, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 8. Reject a nonexistent user account.
test("returns 404 when volunteer user account does not exist", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[], []],
    ],
  });

  await assert.rejects(
    createVolunteer(validVolunteer, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
});

// 9. Prevent duplicate volunteer profiles.
test("rejects duplicate volunteer profiles", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "ACTIVE",
        role_name: "VOLUNTEER",
      }], []],
      [[{ volunteer_id: 1 }], []],
    ],
  });

  await assert.rejects(
    createVolunteer(validVolunteer, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 2);
});

// 10. Update an owned volunteer profile.
test("updates an owned volunteer profile and location", async () => {
  const updatedVolunteer = {
    ...volunteerDetails,
    vehicle_type: "CAR",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        location_id: 12,
      }], []],
      [{ affectedRows: 1 }, []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [updatedVolunteer],
  });

  const result = await updateVolunteer(
    1,
    {
      ...validVolunteer,
      vehicleType: "CAR",
      isAdmin: false,
    },
    { dbPool }
  );

  assert.deepEqual(result, updatedVolunteer);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 3);
  assert.match(calls.connectionQueries[1].sql, /UPDATE volunteers/);
  assert.match(calls.connectionQueries[2].sql, /UPDATE locations/);
});

// 11. Allow ADMIN to update another volunteer profile.
test("allows admin to update another user's volunteer profile", async () => {
  const updatedVolunteer = {
    ...volunteerDetails,
    vehicle_type: "VAN",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        location_id: 12,
      }], []],
      [{ affectedRows: 1 }, []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [updatedVolunteer],
  });

  const result = await updateVolunteer(
    1,
    {
      ...validVolunteer,
      userId: 99,
      isAdmin: true,
      vehicleType: "VAN",
    },
    { dbPool }
  );

  assert.deepEqual(result, updatedVolunteer);
  assert.ok(calls.events.includes("COMMIT"));
});

// 12. Prevent unauthorized volunteer profile updates.
test("prevents updating another user's volunteer profile", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        location_id: 12,
      }], []],
    ],
  });

  await assert.rejects(
    updateVolunteer(
      1,
      {
        ...validVolunteer,
        userId: 11,
        isAdmin: false,
      },
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 13. Admin verifies a pending volunteer.
test("allows admin to verify a pending volunteer", async () => {
  const verifiedVolunteer = {
    ...volunteerDetails,
    verification_status: "VERIFIED",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        verification_status: "PENDING",
      }], []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [verifiedVolunteer],
  });

  const result = await updateVolunteerVerificationStatus(
    1,
    "VERIFIED",
    { dbPool }
  );

  assert.deepEqual(result, verifiedVolunteer);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 2);
  assert.match(
    calls.connectionQueries[1].sql,
    /UPDATE volunteers/
  );
});

// 14. Prevent repeated volunteer verification.
test("rejects verification of an already reviewed volunteer", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        verification_status: "VERIFIED",
      }], []],
    ],
  });

  await assert.rejects(
    updateVolunteerVerificationStatus(
      1,
      "REJECTED",
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.poolQueries.length, 0);
});

// 15. Reject invalid verification status before database access.
test("rejects an unsupported volunteer verification status", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async getConnection() {
      connectionRequests++;
      throw new Error("Database should not be accessed");
    },
  };

  await assert.rejects(
    updateVolunteerVerificationStatus(
      1,
      "PENDING",
      { dbPool }
    ),
    TypeError
  );

  assert.equal(connectionRequests, 0);
});

// 16. Volunteer can mark their own verified profile AVAILABLE.
test("allows a verified volunteer to become available", async () => {
  const availableVolunteer = {
    ...volunteerDetails,
    availability_status: "AVAILABLE",
    verification_status: "VERIFIED",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        verification_status: "VERIFIED",
        availability_status: "OFFLINE",
      }], []],
      [[{ status: "ACTIVE" }], []],
      [[], []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [availableVolunteer],
  });

  const result = await updateVolunteerAvailability(
    1,
    {
      userId: 10,
      isAdmin: false,
      availabilityStatus: "AVAILABLE",
    },
    { dbPool }
  );

  assert.deepEqual(result, availableVolunteer);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 4);

  assert.match(
    calls.connectionQueries[3].sql,
    /UPDATE volunteers/
  );

  assert.deepEqual(
    calls.connectionQueries[3].params,
    ["AVAILABLE", 1]
  );
});

// 17. Return null when the volunteer profile does not exist.
test("returns null when changing availability of a nonexistent volunteer", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[], []],
    ],
  });

  const result = await updateVolunteerAvailability(
    999,
    {
      userId: 10,
      availabilityStatus: "OFFLINE",
    },
    { dbPool }
  );

  assert.equal(result, null);
  assert.ok(calls.events.includes("COMMIT"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 18. Prevent another user from changing volunteer availability.
test("prevents unauthorized volunteer availability changes", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        verification_status: "VERIFIED",
        availability_status: "OFFLINE",
      }], []],
    ],
  });

  await assert.rejects(
    updateVolunteerAvailability(
      1,
      {
        userId: 11,
        isAdmin: false,
        availabilityStatus: "AVAILABLE",
      },
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 19. Reject availability changes for an inactive user account.
test("prevents inactive users from changing volunteer availability", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        verification_status: "VERIFIED",
        availability_status: "OFFLINE",
      }], []],
      [[{ status: "INACTIVE" }], []],
    ],
  });

  await assert.rejects(
    updateVolunteerAvailability(
      1,
      {
        userId: 10,
        availabilityStatus: "AVAILABLE",
      },
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 2);
});

// 20. Prevent manual availability changes during active assignments.
test("prevents availability changes when an active assignment exists", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        verification_status: "VERIFIED",
        availability_status: "BUSY",
      }], []],
      [[{ status: "ACTIVE" }], []],
      [[{ assignment_id: 5 }], []],
    ],
  });

  await assert.rejects(
    updateVolunteerAvailability(
      1,
      {
        userId: 10,
        availabilityStatus: "OFFLINE",
      },
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 3);
});

// 21. Only verified volunteers can become available.
test("prevents an unverified volunteer from becoming available", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        volunteer_id: 1,
        user_id: 10,
        verification_status: "PENDING",
        availability_status: "OFFLINE",
      }], []],
      [[{ status: "ACTIVE" }], []],
      [[], []],
    ],
  });

  await assert.rejects(
    updateVolunteerAvailability(
      1,
      {
        userId: 10,
        availabilityStatus: "AVAILABLE",
      },
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 3);
});

// 22. Reject manual BUSY status.
test("does not allow volunteers to manually set BUSY status", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async getConnection() {
      connectionRequests++;
      throw new Error("Database should not be accessed");
    },
  };

  await assert.rejects(
    updateVolunteerAvailability(
      1,
      {
        userId: 10,
        availabilityStatus: "BUSY",
      },
      { dbPool }
    ),
    TypeError
  );

  assert.equal(connectionRequests, 0);
});

// 23. Reject invalid volunteer IDs before database access.
test("rejects invalid volunteer IDs", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async getConnection() {
      connectionRequests++;
      throw new Error("Database should not be accessed");
    },
  };

  await assert.rejects(
    updateVolunteer(
      0,
      {
        ...validVolunteer,
        userId: 10,
      },
      { dbPool }
    ),
    TypeError
  );

  assert.equal(connectionRequests, 0);
});

// 24. Reject invalid user IDs during profile creation.
test("rejects invalid user IDs before opening a transaction", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async getConnection() {
      connectionRequests++;
      throw new Error("Database should not be accessed");
    },
  };

  await assert.rejects(
    createVolunteer(
      {
        ...validVolunteer,
        userId: 0,
      },
      { dbPool }
    ),
    TypeError
  );

  assert.equal(connectionRequests, 0);
});
