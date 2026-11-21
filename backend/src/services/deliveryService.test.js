
import test from "node:test";
import assert from "node:assert/strict";

import {
  getDeliveryAssignmentById,
  getAllDeliveryAssignments,
  getDeliveryAssignmentsByVolunteerUserId,
  assignPickupRequestToVolunteer,
  startPickup,
  confirmPickup,
  completeDelivery,
  failDeliveryAssignment,
  cancelDeliveryAssignment,
} from "./deliveryService.js";

const assignmentDetails = {
  assignment_id: 8,
  pickup_request_id: 5,
  volunteer_id: 1,
  assignment_status: "ASSIGNED",
  pickup_status: "ASSIGNED",
  distance_km: 1.5,
};

const initialRequest = {
  pickup_request_id: 5,
  listing_id: 7,
  requirement_id: 10,
  recipient_id: 1,
};

const validPayload = {
  pickupRequestId: 5,
  volunteerId: 1,
};

function createMockDb({
  poolResults = [],
  connectionResults = [],
} = {}) {
  const calls = {
    poolQueries: [],
    connectionQueries: [],
    events: [],
  };

  let poolIndex = 0;
  let connectionIndex = 0;

  const connection = {
    async beginTransaction() {
      calls.events.push("BEGIN");
    },

    async execute(sql, params = []) {
      calls.connectionQueries.push({ sql, params });

      if (connectionIndex >= connectionResults.length) {
        throw new Error("Unexpected database query");
      }

      const result = connectionResults[connectionIndex++];

        if (result instanceof Error) {
            throw result;
        }

        return result;
    },

    async commit() {
      calls.events.push("COMMIT");
    },

    async rollback() {
      calls.events.push("ROLLBACK");
    },

    release() {
      calls.events.push("RELEASE");
    },
  };

  const dbPool = {
    async getConnection() {
      return connection;
    },

    async execute(sql, params = []) {
      calls.poolQueries.push({ sql, params });

      if (poolIndex >= poolResults.length) {
        throw new Error("Unexpected pool query");
      }

      return poolResults[poolIndex++];
    },
  };

  return { dbPool, calls };
}

function createSuccessfulAssignmentMock({
  request = initialRequest,
  listing = {
    listing_id: 7,
    donor_id: 2,
    status: "MATCHED",
    is_available_now: 1,
    is_within_safety_window: 1,
  },
  requirement = {
    requirement_id: 10,
    recipient_id: 1,
    status: "OPEN",
    is_within_need_window: 1,
  },
  recipient = {
    recipient_id: 1,
    user_id: 20,
    location_id: 4,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  donor = {
    donor_id: 2,
    location_id: 3,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  listingRequests = [
    {
      pickup_request_id: 5,
      listing_id: 7,
      recipient_id: 1,
      requirement_id: 10,
      status: "PENDING",
    },
  ],
  listingAssignments = [],
  volunteer = {
    volunteer_id: 1,
    user_id: 30,
    location_id: 2,
    vehicle_type: "BIKE",
    availability_status: "AVAILABLE",
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  otherActiveAssignments = [],
  locationRows = [
    {
      donor_latitude: 18.5204,
      donor_longitude: 73.8567,
      recipient_latitude: 18.5304,
      recipient_longitude: 73.8667,
    },
  ],
  insertResult = { insertId: 8 },
  requestUpdateResult = { affectedRows: 1 },
  volunteerUpdateResult = { affectedRows: 1 },
  detailRows = [assignmentDetails],
} = {}) {
  const connectionResults = [
    [[listing], []],
  ];

  if (request.requirement_id !== null) {
    connectionResults.push([
      [requirement],
      [],
    ]);
  }

  connectionResults.push(
    [[recipient], []],
    [[donor], []],
    [listingRequests, []],
    [listingAssignments, []],
    [volunteer ? [volunteer] : [], []],
    [otherActiveAssignments, []],
    [locationRows, []],
    [insertResult, []],
    [requestUpdateResult, []],
    [volunteerUpdateResult, []]
  );

  return createMockDb({
    poolResults: [
      [request ? [request] : [], []],
      [detailRows, []],
    ],
    connectionResults,
  });
}

// 1. Fetch one delivery assignment by ID.
test("fetches a delivery assignment by ID", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[assignmentDetails], []],
    ],
  });

  const result = await getDeliveryAssignmentById(
    8,
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);
  assert.deepEqual(calls.poolQueries[0].params, [8]);
  assert.match(
    calls.poolQueries[0].sql,
    /delivery_assignments/
  );
});

// 2. Return null for an unknown assignment.
test("returns null when a delivery assignment does not exist", async () => {
  const { dbPool } = createMockDb({
    poolResults: [
      [[], []],
    ],
  });

  const result = await getDeliveryAssignmentById(
    999,
    { dbPool }
  );

  assert.equal(result, null);
});

// 3. Fetch all delivery assignments.
test("fetches all delivery assignments", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[assignmentDetails], []],
    ],
  });

  const result = await getAllDeliveryAssignments({ dbPool });

  assert.deepEqual(result, [assignmentDetails]);
  assert.match(
    calls.poolQueries[0].sql,
    /ORDER BY da\.assigned_at DESC/
  );
});

// 4. Fetch delivery assignments by volunteer user ID.
test("fetches delivery assignments belonging to a volunteer user", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[assignmentDetails], []],
    ],
  });

  const result = await getDeliveryAssignmentsByVolunteerUserId(
    30,
    { dbPool }
  );

  assert.deepEqual(result, [assignmentDetails]);
  assert.deepEqual(calls.poolQueries[0].params, [30]);
  assert.match(
    calls.poolQueries[0].sql,
    /v\.user_id = \?/
  );
});

// 5. Reject invalid assignment IDs before database access.
test("rejects invalid assignment IDs", async () => {
  let databaseCalls = 0;

  const dbPool = {
    async execute() {
      databaseCalls++;
      return [[], []];
    },
  };

  for (const id of [0, -1, 1.5, "8", 2147483648]) {
    await assert.rejects(
      getDeliveryAssignmentById(id, { dbPool }),
      (error) => error.statusCode === 400
    );
  }

  assert.equal(databaseCalls, 0);
});

// 6. Reject invalid volunteer user IDs before database access.
test("rejects invalid volunteer user IDs", async () => {
  let databaseCalls = 0;

  const dbPool = {
    async execute() {
      databaseCalls++;
      return [[], []];
    },
  };

  await assert.rejects(
    getDeliveryAssignmentsByVolunteerUserId(0, { dbPool }),
    (error) => error.statusCode === 401
  );

  assert.equal(databaseCalls, 0);
});

// 7. Return null if the pickup request does not exist.
test("returns null when assigning a nonexistent pickup request", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[], []],
    ],
  });

  const result = await assignPickupRequestToVolunteer(
    validPayload,
    { dbPool }
  );

  assert.equal(result, null);
  assert.equal(calls.events.length, 0);
  assert.equal(calls.connectionQueries.length, 0);
});

// 8. Reject invalid assignment IDs before database access.
test("rejects invalid pickup and volunteer IDs", async () => {
  let databaseCalls = 0;

  const dbPool = {
    async execute() {
      databaseCalls++;
      return [[], []];
    },
  };

  for (const payload of [
    { pickupRequestId: 0, volunteerId: 1 },
    { pickupRequestId: 5, volunteerId: 0 },
    { pickupRequestId: "5", volunteerId: 1 },
    { pickupRequestId: 5, volunteerId: 2147483648 },
  ]) {
    await assert.rejects(
      assignPickupRequestToVolunteer(payload, { dbPool }),
      (error) => error.statusCode === 400
    );
  }

  assert.equal(databaseCalls, 0);
});

// 9. Successfully assign a pickup request to a volunteer.
test("assigns a pickup request and marks the volunteer BUSY", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock();

  const result = await assignPickupRequestToVolunteer(
    validPayload,
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 12);

  assert.match(
    calls.connectionQueries[0].sql,
    /FROM food_listings/
  );

  assert.match(
    calls.connectionQueries[0].sql,
    /FOR UPDATE/
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FROM recipient_requirements/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /FROM recipient_organizations/
  );

  assert.match(
    calls.connectionQueries[4].sql,
    /FROM pickup_requests/
  );

  assert.match(
    calls.connectionQueries[5].sql,
    /FROM delivery_assignments/
  );

  assert.match(
    calls.connectionQueries[6].sql,
    /FROM volunteers/
  );

  assert.match(
    calls.connectionQueries[9].sql,
    /INSERT INTO delivery_assignments/
  );

  assert.deepEqual(
    calls.connectionQueries[9].params,
    [
      5,
      1,
      calls.connectionQueries[9].params[2],
    ]
  );

  assert.match(
    calls.connectionQueries[10].sql,
    /SET status = 'ASSIGNED'/
  );

  assert.match(
    calls.connectionQueries[11].sql,
    /SET availability_status = 'BUSY'/
  );

  assert.deepEqual(
    calls.connectionQueries[10].params,
    [5]
  );

  assert.deepEqual(
    calls.connectionQueries[11].params,
    [1]
  );

  assert.equal(calls.poolQueries.length, 2);
});

// 10. Reject a listing that has passed its safety deadline.
test("rejects assignment when the food listing is outside its safety window", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    listing: {
      listing_id: 7,
      donor_id: 2,
      status: "MATCHED",
      is_available_now: 1,
      is_within_safety_window: 0,
    },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 11. Reject an ineligible recipient requirement.
test("rejects assignment when the recipient requirement is no longer eligible", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    requirement: {
      requirement_id: 10,
      recipient_id: 1,
      status: "FULFILLED",
      is_within_need_window: 1,
    },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 2);
});

// 12. Reject pickup requests that are not pending.
test("rejects assignment of a pickup request that is not pending", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        status: "ASSIGNED",
      },
    ],
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 5);
});

// 13. Prevent multiple active assignments for the same pickup request.
test("prevents a second active assignment for the same pickup request", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    listingAssignments: [
      {
        assignment_id: 7,
        pickup_request_id: 5,
        volunteer_id: 2,
        status: "ASSIGNED",
        pickup_started_at: null,
        picked_up_at: null,
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 14. Do not reassign an already collected pickup request.
test("prevents reassignment after food has been collected", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    listingAssignments: [
      {
        assignment_id: 7,
        pickup_request_id: 5,
        volunteer_id: 2,
        status: "CANCELLED",
        pickup_started_at: "2026-11-21 10:00:00",
        picked_up_at: "2026-11-21 10:15:00",
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 15. Reject an unverified or inactive volunteer.
test("rejects an unverified volunteer", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 30,
      location_id: 2,
      availability_status: "AVAILABLE",
      verification_status: "PENDING",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 7);
});

// 16. Reject a volunteer who is not available.
test("rejects assignment to a volunteer who is not available", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 30,
      location_id: 2,
      availability_status: "BUSY",
      verification_status: "VERIFIED",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 7);
});

// 17. Prevent assigning a volunteer with another active assignment.
test("prevents assignment to a volunteer with another active delivery", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    otherActiveAssignments: [
      { assignment_id: 15 },
    ],
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 8);
});

// 18. Keep assignment creation transactional if pickup update fails.
test("rolls back assignment when pickup status cannot be updated", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    requestUpdateResult: { affectedRows: 0 },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    /Pickup request could not be assigned/
  );

  assert.ok(calls.events.includes("BEGIN"));
  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 19. Roll back if volunteer availability cannot be updated.
test("rolls back assignment when volunteer availability update fails", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    volunteerUpdateResult: { affectedRows: 0 },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    /Volunteer availability changed during assignment/
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
  assert.ok(calls.events.includes("RELEASE"));
});

// 20. Reject an unverified donor's listing.
test("rejects assignment when the donor is not verified", async () => {
  const { dbPool, calls } = createSuccessfulAssignmentMock({
    donor: {
      donor_id: 2,
      location_id: 3,
      verification_status: "PENDING",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    assignPickupRequestToVolunteer(validPayload, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 4);
});

function createStartPickupMock({
  initialAssignment = {
    assignment_id: 8,
    pickup_request_id: 5,
    volunteer_id: 1,
    listing_id: 7,
    requirement_id: 10,
    recipient_id: 1,
    volunteer_user_id: 30,
  },
  listing = {
    listing_id: 7,
    status: "MATCHED",
    is_available_now: 1,
    is_within_safety_window: 1,
  },
  requirement = {
    requirement_id: 10,
    recipient_id: 1,
    status: "OPEN",
    is_within_need_window: 1,
  },
  recipient = {
    recipient_id: 1,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  listingRequests = [
    {
      pickup_request_id: 5,
      listing_id: 7,
      recipient_id: 1,
      requirement_id: 10,
      status: "ASSIGNED",
    },
  ],
  assignments = [
    {
      assignment_id: 8,
      pickup_request_id: 5,
      volunteer_id: 1,
      status: "ASSIGNED",
      pickup_started_at: null,
      picked_up_at: null,
      delivered_at: null,
    },
  ],
  volunteer = {
    volunteer_id: 1,
    user_id: 30,
    availability_status: "BUSY",
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  updateResult = { affectedRows: 1 },
} = {}) {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[initialAssignment], []],
      [[assignmentDetails], []],
    ],
    connectionResults: [
      [[listing], []],
      [[requirement], []],
      [[recipient], []],
      [listingRequests, []],
      [assignments, []],
      [[volunteer], []],
      [updateResult, []],
    ],
  });

  return { dbPool, calls };
}

// 21. Successfully start pickup.
test("starts pickup and records its timestamp", async () => {
  const { dbPool, calls } = createStartPickupMock();

  const result = await startPickup(
    8,
    30,
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 7);

  assert.match(
    calls.connectionQueries[0].sql,
    /FROM food_listings/
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FROM recipient_requirements/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /FROM recipient_organizations/
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /FROM pickup_requests/
  );

  assert.match(
    calls.connectionQueries[4].sql,
    /FROM delivery_assignments/
  );

  assert.match(
    calls.connectionQueries[5].sql,
    /FROM volunteers/
  );

  assert.match(
    calls.connectionQueries[6].sql,
    /SET pickup_started_at = NOW\(\)/
  );

  assert.deepEqual(
    calls.connectionQueries[6].params,
    [8]
  );
});

// 22. Return null for a nonexistent assignment.
test("returns null when starting a nonexistent assignment", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[], []],
    ],
  });

  const result = await startPickup(999, 30, { dbPool });

  assert.equal(result, null);
  assert.equal(calls.connectionQueries.length, 0);
  assert.equal(calls.events.length, 0);
});

// 23. Prevent another volunteer from starting the assignment.
test("prevents another volunteer from starting the assignment", async () => {
  const { dbPool, calls } = createStartPickupMock();

  await assert.rejects(
    startPickup(8, 99, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.equal(calls.events.length, 0);
  assert.equal(calls.connectionQueries.length, 0);
});

// 24. Reject invalid assignment and user IDs.
test("rejects invalid IDs when starting pickup", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async execute() {
      assert.fail("Database query should not execute");
    },

    async getConnection() {
      connectionRequests++;
      throw new Error("Database connection should not be requested");
    },
  };

  await assert.rejects(
    startPickup(0, 30, { dbPool }),
    (error) => error.statusCode === 400
  );

  await assert.rejects(
    startPickup(8, 0, { dbPool }),
    (error) => error.statusCode === 401
  );

  assert.equal(connectionRequests, 0);
});

// 25. Reject a listing outside its safety period.
test("rejects pickup when the listing safety deadline has passed", async () => {
  const { dbPool, calls } = createStartPickupMock({
    listing: {
      listing_id: 7,
      status: "MATCHED",
      is_available_now: 1,
      is_within_safety_window: 0,
    },
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 26. Reject a pickup request that is not assigned.
test("rejects starting pickup for a non-assigned request", async () => {
  const { dbPool, calls } = createStartPickupMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        status: "PENDING",
      },
    ],
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 4);
});

// 27. Prevent duplicate pickup starts.
test("prevents starting pickup more than once", async () => {
  const { dbPool, calls } = createStartPickupMock({
    assignments: [
      {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        status: "ASSIGNED",
        pickup_started_at: "2026-11-21 10:00:00",
        picked_up_at: null,
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 5);
});

// 28. Verify ownership again after acquiring database locks.
test("rejects pickup when the locked volunteer belongs to another user", async () => {
  const { dbPool, calls } = createStartPickupMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 99,
      availability_status: "BUSY",
      verification_status: "VERIFIED",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 29. Reject an inactive or unverified volunteer.
test("rejects starting pickup for an inactive volunteer", async () => {
  const { dbPool, calls } = createStartPickupMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 30,
      availability_status: "BUSY",
      verification_status: "VERIFIED",
      user_status: "INACTIVE",
    },
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 30. Do not start pickup when volunteer availability is inconsistent.
test("rejects pickup when volunteer is not marked BUSY", async () => {
  const { dbPool, calls } = createStartPickupMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 30,
      availability_status: "AVAILABLE",
      verification_status: "VERIFIED",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 31. Roll back when pickup timestamp cannot be recorded.
test("rolls back when pickup start timestamp update fails", async () => {
  const { dbPool, calls } = createStartPickupMock({
    updateResult: { affectedRows: 0 },
  });

  await assert.rejects(
    startPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("BEGIN"));
  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.ok(!calls.events.includes("COMMIT"));
});

function createConfirmPickupMock({
  initialAssignment = {
    assignment_id: 8,
    pickup_request_id: 5,
    volunteer_id: 1,
    listing_id: 7,
    requirement_id: 10,
    recipient_id: 1,
    volunteer_user_id: 30,
  },
  listing = {
    listing_id: 7,
    status: "MATCHED",
    is_within_safety_window: 1,
  },
  requirement = {
    requirement_id: 10,
    recipient_id: 1,
    status: "OPEN",
  },
  recipient = {
    recipient_id: 1,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  listingRequests = [
    {
      pickup_request_id: 5,
      listing_id: 7,
      recipient_id: 1,
      requirement_id: 10,
      status: "ASSIGNED",
    },
  ],
  assignments = [
    {
      assignment_id: 8,
      pickup_request_id: 5,
      volunteer_id: 1,
      status: "ASSIGNED",
      pickup_started_at: "2026-11-21 10:00:00",
      picked_up_at: null,
      delivered_at: null,
    },
  ],
  volunteer = {
    volunteer_id: 1,
    user_id: 30,
    availability_status: "BUSY",
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  assignmentUpdate = { affectedRows: 1 },
  requestUpdate = { affectedRows: 1 },
  listingUpdate = { affectedRows: 1 },
  auditResult = [{ affectedRows: 1 }, []],
} = {}) {
  const connectionResults = [
    [[listing], []],
    [[requirement], []],
    [[recipient], []],
    [listingRequests, []],
    [assignments, []],
    [[volunteer], []],
    [assignmentUpdate, []],
    [requestUpdate, []],
  ];

  if (listing.status === "MATCHED") {
    connectionResults.push(
      [listingUpdate, []],
      auditResult
    );
  }

  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[initialAssignment], []],
      [[assignmentDetails], []],
    ],
    connectionResults,
  });

  return { dbPool, calls };
}

// 32. Successfully confirm food collection.
test("confirms food collection and updates assignment, request and listing", async () => {
  const { dbPool, calls } = createConfirmPickupMock();

  const result = await confirmPickup(
    8,
    30,
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 10);

  assert.match(
    calls.connectionQueries[0].sql,
    /FROM food_listings/
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FROM recipient_requirements/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /FROM recipient_organizations/
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /FROM pickup_requests/
  );

  assert.match(
    calls.connectionQueries[4].sql,
    /FROM delivery_assignments/
  );

  assert.match(
    calls.connectionQueries[5].sql,
    /FROM volunteers/
  );

  assert.match(
    calls.connectionQueries[6].sql,
    /SET status = 'IN_TRANSIT'/
  );

  assert.match(
    calls.connectionQueries[6].sql,
    /picked_up_at = NOW\(\)/
  );

  assert.match(
    calls.connectionQueries[7].sql,
    /SET status = 'PICKED_UP'/
  );

  assert.match(
    calls.connectionQueries[8].sql,
    /SET status = 'PICKED_UP'/
  );

  assert.match(
    calls.connectionQueries[9].sql,
    /INSERT INTO food_listing_status_history/
  );

  assert.deepEqual(
    calls.connectionQueries[9].params,
    [
      7,
      "MATCHED",
      "PICKED_UP",
      "FOOD_COLLECTED",
      30,
    ]
  );
});

// 33. Return null when assignment does not exist.
test("returns null when confirming a nonexistent assignment", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[], []],
    ],
  });

  const result = await confirmPickup(
    999,
    30,
    { dbPool }
  );

  assert.equal(result, null);
  assert.equal(calls.connectionQueries.length, 0);
  assert.equal(calls.events.length, 0);
});

// 34. Prevent another volunteer from confirming collection.
test("prevents another volunteer from confirming food collection", async () => {
  const { dbPool, calls } = createConfirmPickupMock();

  await assert.rejects(
    confirmPickup(8, 99, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.equal(calls.events.length, 0);
  assert.equal(calls.connectionQueries.length, 0);
});

// 35. Reject invalid assignment and user IDs.
test("rejects invalid IDs when confirming food collection", async () => {
  let databaseConnections = 0;

  const dbPool = {
    async execute() {
      assert.fail("Database query should not execute");
    },

    async getConnection() {
      databaseConnections++;
      throw new Error("Unexpected database connection");
    },
  };

  await assert.rejects(
    confirmPickup(0, 30, { dbPool }),
    (error) => error.statusCode === 400
  );

  await assert.rejects(
    confirmPickup(8, 0, { dbPool }),
    (error) => error.statusCode === 401
  );

  assert.equal(databaseConnections, 0);
});

// 36. Reject food collection after the safety deadline.
test("rejects food collection outside the listing safety window", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    listing: {
      listing_id: 7,
      status: "MATCHED",
      is_within_safety_window: 0,
    },
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 37. Reject a pickup request that is not ASSIGNED.
test("rejects collection for a pickup request that is not assigned", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        status: "PENDING",
      },
    ],
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 4);
});

// 38. Require pickup to be started before collection.
test("rejects food collection when pickup has not been started", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    assignments: [
      {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        status: "ASSIGNED",
        pickup_started_at: null,
        picked_up_at: null,
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 5);
});

// 39. Prevent duplicate collection confirmation.
test("prevents duplicate food collection confirmation", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    assignments: [
      {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        status: "IN_TRANSIT",
        pickup_started_at: "2026-11-21 10:00:00",
        picked_up_at: "2026-11-21 10:15:00",
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 5);
});

// 40. Reject a volunteer who is not marked BUSY.
test("rejects collection when volunteer availability is inconsistent", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    volunteer: {
      volunteer_id: 1,
      user_id: 30,
      availability_status: "AVAILABLE",
      verification_status: "VERIFIED",
      user_status: "ACTIVE",
    },
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 6);
});

// 41. Update listing history only on its first transition.
test("does not create duplicate listing history when listing is already picked up", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    listing: {
      listing_id: 7,
      status: "PICKED_UP",
      is_within_safety_window: 1,
    },
  });

  await confirmPickup(8, 30, { dbPool });

  assert.equal(calls.connectionQueries.length, 8);

  assert.ok(
    !calls.connectionQueries.some((query) =>
      query.sql.includes("food_listing_status_history")
    )
  );

  assert.ok(
    !calls.connectionQueries.some((query) =>
      query.sql.includes("UPDATE food_listings")
    )
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 42. Roll back when assignment status update fails.
test("rolls back when assignment cannot enter IN_TRANSIT", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    assignmentUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 43. Roll back when pickup request status update fails.
test("rolls back when pickup request cannot become PICKED_UP", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    requestUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 44. Roll back when listing status update fails.
test("rolls back when listing cannot become PICKED_UP", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    listingUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 45. Roll back all status changes when audit insertion fails.
test("rolls back pickup confirmation when listing history insertion fails", async () => {
  const { dbPool, calls } = createConfirmPickupMock({
    auditResult: new Error("Simulated audit insertion failure"),
  });

  await assert.rejects(
    confirmPickup(8, 30, { dbPool }),
    /Simulated audit insertion failure/
  );

  assert.ok(calls.events.includes("BEGIN"));
  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.ok(!calls.events.includes("COMMIT"));
});

const deliveredAssignmentDetails = {
  ...assignmentDetails,
  assignment_status: "DELIVERED",
  pickup_status: "DELIVERED",
};

function createCompleteDeliveryMock({
  initialAssignment = {
    assignment_id: 8,
    pickup_request_id: 5,
    volunteer_id: 1,
    listing_id: 7,
    requirement_id: 10,
    recipient_id: 1,
    volunteer_user_id: 30,
  },
  listing = {
    listing_id: 7,
    status: "PICKED_UP",
    safe_until: "2026-11-21 10:00:00",
  },
  requirement = {
    requirement_id: 10,
    recipient_id: 1,
    quantity_required: 8,
    status: "OPEN",
  },
  recipient = {
    recipient_id: 1,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  listingRequests = [
    {
      pickup_request_id: 5,
      listing_id: 7,
      recipient_id: 1,
      requirement_id: 10,
      requested_quantity: 3,
      status: "PICKED_UP",
    },
  ],
  assignments = [
    {
      assignment_id: 8,
      pickup_request_id: 5,
      volunteer_id: 1,
      status: "IN_TRANSIT",
      pickup_started_at: "2026-11-21 10:00:00",
      picked_up_at: "2026-11-21 10:15:00",
      delivered_at: null,
    },
  ],
  volunteer = {
    volunteer_id: 1,
    user_id: 30,
    availability_status: "BUSY",
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  existingTransactions = [],
  assignmentUpdate = { affectedRows: 1 },
  requestUpdate = { affectedRows: 1 },
  transactionInsertResult = { affectedRows: 1, insertId: 100 },
  deliveredQuantities = [
    { delivered_quantity: 3 },
  ],
  requirementUpdate = { affectedRows: 1 },
  listingUpdate = { affectedRows: 1 },
  auditResult = [{ affectedRows: 1 }, []],
  otherActiveAssignments = [],
  volunteerUpdate = { affectedRows: 1 },
  detailRows = [deliveredAssignmentDetails],
} = {}) {
  const hasRequirement =
    initialAssignment.requirement_id !== null;

  const allListingRequestsDelivered = listingRequests
    .filter((item) => item.status !== "CANCELLED")
    .every((item) =>
      Number(item.pickup_request_id) ===
        Number(initialAssignment.pickup_request_id)
        ? true
        : item.status === "DELIVERED"
    );

  const connectionResults = [
    [[listing], []],
  ];

  if (hasRequirement) {
    connectionResults.push([
      [requirement],
      [],
    ]);
  }

  connectionResults.push(
    [[recipient], []],
    [listingRequests, []],
    [assignments, []],
    [[volunteer], []],
    [existingTransactions, []],
    [assignmentUpdate, []],
    [requestUpdate, []]
  );

  if (transactionInsertResult instanceof Error) {
    connectionResults.push(transactionInsertResult);
  } else {
    connectionResults.push([
      transactionInsertResult,
      [],
    ]);
  }

  if (hasRequirement) {
    connectionResults.push(
      [deliveredQuantities, []],
      [requirementUpdate, []]
    );
  }

  if (allListingRequestsDelivered) {
    connectionResults.push(
      [listingUpdate, []],
      auditResult
    );
  }

  connectionResults.push(
    [otherActiveAssignments, []],
    [volunteerUpdate, []]
  );

  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[initialAssignment], []],
      [detailRows, []],
    ],
    connectionResults,
  });

  return { dbPool, calls };
}

function createResolveAssignmentMock({
  initialAssignment = {
    assignment_id: 8,
    pickup_request_id: 5,
    volunteer_id: 1,
    listing_id: 7,
    requirement_id: 10,
    recipient_id: 1,
    volunteer_user_id: 30,
  },
  listing = {
    listing_id: 7,
    donor_id: 2,
    status: "MATCHED",
    is_within_safety_window: 1,
  },
  requirement = {
    requirement_id: 10,
    recipient_id: 1,
    status: "OPEN",
    is_within_need_window: 1,
  },
  recipient = {
    recipient_id: 1,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  donor = {
    donor_id: 2,
    verification_status: "VERIFIED",
    user_status: "ACTIVE",
  },
  listingRequests = [
    {
      pickup_request_id: 5,
      listing_id: 7,
      recipient_id: 1,
      requirement_id: 10,
      status: "ASSIGNED",
    },
  ],
  assignments = [
    {
      assignment_id: 8,
      pickup_request_id: 5,
      volunteer_id: 1,
      status: "ASSIGNED",
      pickup_started_at: "2026-11-21 10:00:00",
      picked_up_at: null,
      delivered_at: null,
    },
  ],
  volunteer = {
    volunteer_id: 1,
    user_id: 30,
    availability_status: "BUSY",
  },
  activeRequests = [{ active_count: 0 }],
  otherActiveAssignments = [],
  assignmentUpdate = { affectedRows: 1 },
  requestUpdate = { affectedRows: 1 },
  listingUpdate = { affectedRows: 1 },
  auditResult = [{ affectedRows: 1 }, []],
  volunteerUpdate = { affectedRows: 1 },
  detailRows = [assignmentDetails],
} = {}) {
  const hasRequirement =
    initialAssignment.requirement_id !== null;

  const listingEligible =
    ["MATCHED", "PICKED_UP"].includes(listing.status) &&
    Number(listing.is_within_safety_window) === 1;

  const requirementEligible =
    requirement === null ||
    (
      ["OPEN", "PARTIALLY_FULFILLED"].includes(
        requirement.status
      ) &&
      Number(requirement.is_within_need_window) === 1
    );

  const canReassign =
    listingEligible &&
    requirementEligible &&
    recipient.user_status === "ACTIVE" &&
    recipient.verification_status === "VERIFIED" &&
    donor.user_status === "ACTIVE" &&
    donor.verification_status === "VERIFIED";

  const nextPickupStatus = canReassign
    ? "PENDING"
    : "CANCELLED";

  const shouldCheckActiveRequests =
    nextPickupStatus === "CANCELLED" &&
    listing.status === "MATCHED" &&
    Number(listing.is_within_safety_window) === 1;

  const shouldReopenListing =
    shouldCheckActiveRequests &&
    Number(activeRequests[0]?.active_count || 0) === 0;

  const newAvailabilityStatus =
    otherActiveAssignments.length > 0
      ? "BUSY"
      : volunteer.availability_status === "BUSY"
        ? "AVAILABLE"
        : volunteer.availability_status;

  const shouldUpdateVolunteer =
    volunteer.availability_status !== newAvailabilityStatus;

  const connectionResults = [
    [[listing], []],
  ];

  if (hasRequirement) {
    connectionResults.push([
      requirement ? [requirement] : [],
      [],
    ]);
  }

  connectionResults.push(
    [[recipient], []],
    [[donor], []],
    [listingRequests, []],
    [assignments, []],
    [[volunteer], []]
  );

  const addWriteResult = (result) => {
    connectionResults.push(
      result instanceof Error
        ? result
        : [result, []]
    );
  };

  addWriteResult(assignmentUpdate);
  addWriteResult(requestUpdate);

  if (shouldCheckActiveRequests) {
    connectionResults.push([
      activeRequests,
      [],
    ]);

    if (shouldReopenListing) {
      addWriteResult(listingUpdate);
      connectionResults.push(auditResult);
    }
  }

  connectionResults.push([
    otherActiveAssignments,
    [],
  ]);

  if (shouldUpdateVolunteer) {
    addWriteResult(volunteerUpdate);
  }

  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[initialAssignment], []],
      [detailRows, []],
    ],
    connectionResults,
  });

  return {
    dbPool,
    calls,
    nextPickupStatus,
    shouldReopenListing,
    newAvailabilityStatus,
  };
}


// 46. Successfully complete a delivery.
test("completes delivery and creates a redistribution transaction", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock();

  const result = await completeDelivery(
    8,
    30,
    { dbPool }
  );

  assert.deepEqual(result, deliveredAssignmentDetails);

  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);

  assert.equal(calls.connectionQueries.length, 16);

  assert.match(
    calls.connectionQueries[0].sql,
    /FROM food_listings/
  );

  assert.match(
    calls.connectionQueries[1].sql,
    /FROM recipient_requirements/
  );

  assert.match(
    calls.connectionQueries[2].sql,
    /FROM recipient_organizations/
  );

  assert.match(
    calls.connectionQueries[3].sql,
    /FROM pickup_requests/
  );

  assert.match(
    calls.connectionQueries[4].sql,
    /FROM delivery_assignments/
  );

  assert.match(
    calls.connectionQueries[5].sql,
    /FROM volunteers/
  );

  assert.match(
    calls.connectionQueries[6].sql,
    /FROM transactions/
  );

  assert.match(
    calls.connectionQueries[7].sql,
    /SET status = 'DELIVERED'/
  );

  assert.match(
    calls.connectionQueries[8].sql,
    /SET status = 'DELIVERED'/
  );

  assert.match(
    calls.connectionQueries[9].sql,
    /INSERT INTO transactions/
  );

  assert.match(
    calls.connectionQueries[9].sql,
    /'REDISTRIBUTION'/
  );

  assert.match(
    calls.connectionQueries[9].sql,
    /'COMPLETED'/
  );

  assert.deepEqual(
    calls.connectionQueries[9].params,
    [5]
  );

  // Delivered quantity is 3 out of the required 8.
  assert.deepEqual(
    calls.connectionQueries[11].params,
    ["PARTIALLY_FULFILLED", 10]
  );

  assert.match(
    calls.connectionQueries[12].sql,
    /UPDATE food_listings/
  );

  assert.deepEqual(
    calls.connectionQueries[13].params,
    [
      7,
      "PICKED_UP",
      "DELIVERED",
      "ALL_PICKUP_REQUESTS_DELIVERED",
      30,
    ]
  );

  // No other active assignments remain.
  assert.deepEqual(
    calls.connectionQueries[15].params,
    ["AVAILABLE", 1]
  );
});

// 47. Complete a delivery even when the safety deadline passed after collection.
test("allows delivery completion after the safety deadline if food was already collected", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listing: {
      listing_id: 7,
      status: "PICKED_UP",
      safe_until: "2026-01-01 10:00:00",
    },
  });

  const result = await completeDelivery(
    8,
    30,
    { dbPool }
  );

  assert.deepEqual(result, deliveredAssignmentDetails);

  assert.doesNotMatch(
    calls.connectionQueries[0].sql,
    /safe_until > NOW/
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 48. Return null for a nonexistent assignment.
test("returns null when completing a nonexistent assignment", async () => {
  const { dbPool, calls } = createMockDb({
    poolResults: [
      [[], []],
    ],
  });

  const result = await completeDelivery(
    999,
    30,
    { dbPool }
  );

  assert.equal(result, null);
  assert.equal(calls.connectionQueries.length, 0);
  assert.equal(calls.events.length, 0);
});

// 49. Prevent another volunteer from completing the assignment.
test("prevents another volunteer from completing the delivery", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock();

  await assert.rejects(
    completeDelivery(8, 99, { dbPool }),
    (error) => error.statusCode === 404
  );

  assert.equal(calls.events.length, 0);
  assert.equal(calls.connectionQueries.length, 0);
});

// 50. Reject invalid assignment and user IDs.
test("rejects invalid IDs when completing delivery", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async execute() {
      assert.fail("Database query should not execute");
    },

    async getConnection() {
      connectionRequests++;
      throw new Error("Unexpected database connection");
    },
  };

  await assert.rejects(
    completeDelivery(0, 30, { dbPool }),
    (error) => error.statusCode === 400
  );

  await assert.rejects(
    completeDelivery(8, 0, { dbPool }),
    (error) => error.statusCode === 401
  );

  assert.equal(connectionRequests, 0);
});

// 51. Reject a listing that has not reached PICKED_UP.
test("rejects delivery completion when listing is not PICKED_UP", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listing: {
      listing_id: 7,
      status: "MATCHED",
    },
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 1);
});

// 52. Reject a pickup request that is not PICKED_UP.
test("rejects delivery completion when pickup request is not PICKED_UP", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        requested_quantity: 3,
        status: "ASSIGNED",
      },
    ],
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 4);
});

// 53. Reject an assignment that is not IN_TRANSIT.
test("rejects delivery completion when assignment is not IN_TRANSIT", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    assignments: [
      {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        status: "ASSIGNED",
        pickup_started_at: "2026-11-21 10:00:00",
        picked_up_at: "2026-11-21 10:15:00",
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 5);
});

// 54. Prevent duplicate transaction creation.
test("rejects delivery completion when transaction already exists", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    existingTransactions: [
      { transaction_id: 100 },
    ],
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.equal(calls.connectionQueries.length, 7);
});

// 55. Mark requirement FULFILLED when delivered quantity meets the requirement.
test("marks requirement FULFILLED when delivered quantity reaches required quantity", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    deliveredQuantities: [
      { delivered_quantity: 8 },
    ],
  });

  await completeDelivery(8, 30, { dbPool });

  assert.deepEqual(
    calls.connectionQueries[11].params,
    ["FULFILLED", 10]
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 56. Do not mark listing DELIVERED when another request remains active.
test("keeps listing PICKED_UP while another pickup request is not delivered", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        requested_quantity: 3,
        status: "PICKED_UP",
      },
      {
        pickup_request_id: 6,
        listing_id: 7,
        recipient_id: 2,
        requirement_id: 11,
        requested_quantity: 2,
        status: "ASSIGNED",
      },
    ],
  });

  await completeDelivery(8, 30, { dbPool });

  assert.ok(
    !calls.connectionQueries.some((query) =>
      query.sql.includes("UPDATE food_listings")
    )
  );

  assert.ok(
    !calls.connectionQueries.some((query) =>
      query.sql.includes("food_listing_status_history")
    )
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 57. Ignore cancelled requests when determining listing completion.
test("marks listing DELIVERED when all remaining requests are delivered or cancelled", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        requested_quantity: 3,
        status: "PICKED_UP",
      },
      {
        pickup_request_id: 6,
        listing_id: 7,
        recipient_id: 2,
        requirement_id: 11,
        requested_quantity: 2,
        status: "CANCELLED",
      },
    ],
  });

  await completeDelivery(8, 30, { dbPool });

  assert.ok(
    calls.connectionQueries.some((query) =>
      query.sql.includes("UPDATE food_listings")
    )
  );

  assert.ok(
    calls.connectionQueries.some((query) =>
      query.sql.includes("food_listing_status_history")
    )
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 58. Keep volunteer BUSY if another active assignment exists.
test("keeps volunteer BUSY when another active assignment remains", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    otherActiveAssignments: [
      { assignment_id: 9 },
    ],
  });

  await completeDelivery(8, 30, { dbPool });

        assert.ok(
            !calls.connectionQueries.some((query) =>
                query.sql.includes("UPDATE volunteers")
            )
        );

        assert.ok(calls.events.includes("COMMIT"));
    });

// 59. Allow completion of a legacy pickup request without a linked requirement.
test("completes delivery when pickup request has no linked requirement", async () => {
    const requestWithoutRequirement = {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        listing_id: 7,
        requirement_id: null,
        recipient_id: 1,
        volunteer_user_id: 30,
    };

  const { dbPool, calls } = createCompleteDeliveryMock({
    initialAssignment: requestWithoutRequirement,
    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: null,
        requested_quantity: 3,
        status: "PICKED_UP",
      },
    ],
  });

  await completeDelivery(8, 30, { dbPool });

  assert.equal(
    calls.connectionQueries.filter((query) =>
      query.sql.includes("recipient_requirements")
    ).length,
    0
  );

  assert.ok(
    calls.connectionQueries.some((query) =>
      query.sql.includes("INSERT INTO transactions")
    )
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 60. Roll back when assignment update fails.
test("rolls back when delivery assignment cannot be completed", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    assignmentUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 61. Roll back when pickup request update fails.
test("rolls back when pickup request cannot be marked DELIVERED", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    requestUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 62. Roll back when transaction insertion fails.
test("rolls back when redistribution transaction insertion fails", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    transactionInsertResult: new Error(
      "Simulated transaction insertion failure"
    ),
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    /Simulated transaction insertion failure/
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 63. Roll back when requirement status update fails.
test("rolls back when requirement fulfillment update fails", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    requirementUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  // The current service executes this UPDATE but does not yet
  // verify affectedRows. This assertion is intentionally expected
  // to reveal whether that safeguard needs to be added.
  assert.ok(calls.events.includes("ROLLBACK"));
});

// 64. Roll back when listing completion update fails.
test("rolls back when listing cannot be marked DELIVERED", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    listingUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 65. Roll back when listing history insertion fails.
test("rolls back when final listing audit insertion fails", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    auditResult: new Error(
      "Simulated delivery audit failure"
    ),
  });

  await assert.rejects(
    completeDelivery(8, 30, { dbPool }),
    /Simulated delivery audit failure/
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 66. Roll back when volunteer availability update fails.
test("rolls back when volunteer availability cannot be recalculated", async () => {
  const { dbPool, calls } = createCompleteDeliveryMock({
    volunteerUpdate: { affectedRows: 0 },
  });

    await assert.rejects(
        completeDelivery(8, 30, { dbPool }),
        (error) => error.statusCode === 409
    );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 67. Volunteer successfully reports a failed pickup before collection.
test("allows a volunteer to fail an assignment before food collection", async () => {
  const { dbPool, calls } = createResolveAssignmentMock();

  const result = await failDeliveryAssignment(
    8,
    30,
    "Vehicle breakdown during pickup",
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);

  const assignmentUpdate = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("UPDATE delivery_assignments")
  );

  assert.ok(assignmentUpdate);
  assert.match(assignmentUpdate.sql, /resolved_at = NOW\(\)/i);
  assert.match(assignmentUpdate.sql, /resolution_reason/i);
  assert.match(assignmentUpdate.sql, /resolved_by_user_id/i);

  assert.deepEqual(assignmentUpdate.params, [
    "FAILED",
    "Vehicle breakdown during pickup",
    30,
    8,
  ]);

  const requestUpdate = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("UPDATE pickup_requests")
  );

  assert.ok(requestUpdate);
  assert.deepEqual(requestUpdate.params, ["PENDING", 5]);

  const volunteerUpdate = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("UPDATE volunteers")
  );

  assert.ok(volunteerUpdate);
  assert.deepEqual(volunteerUpdate.params, ["AVAILABLE", 1]);

  assert.ok(calls.events.includes("COMMIT"));
  assert.ok(!calls.events.includes("ROLLBACK"));
});

// 68. ADMIN cancels an assignment before food collection.
test("allows ADMIN to cancel an assignment and return an eligible pickup request to PENDING", async () => {
  const { dbPool, calls } = createResolveAssignmentMock();

  const result = await cancelDeliveryAssignment(
    8,
    1,
    "Administrative reassignment required",
    {
      dbPool,
      isAdmin: true,
    }
  );

  assert.deepEqual(result, assignmentDetails);

  const assignmentUpdate = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("UPDATE delivery_assignments")
  );

  assert.ok(assignmentUpdate);
  assert.deepEqual(assignmentUpdate.params, [
    "CANCELLED",
    "Administrative reassignment required",
    1,
    8,
  ]);

  const requestUpdate = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("UPDATE pickup_requests")
  );

  assert.ok(requestUpdate);
  assert.deepEqual(requestUpdate.params, ["PENDING", 5]);

  assert.ok(calls.events.includes("COMMIT"));
  assert.ok(!calls.events.includes("ROLLBACK"));
});

// 69. Reject invalid failure reasons before database access.
test("rejects an invalid volunteer failure reason", async () => {
  const { dbPool, calls } = createResolveAssignmentMock();

  await assert.rejects(
    failDeliveryAssignment(8, 30, "Bad", { dbPool }),
    (error) => error.statusCode === 400
  );

  assert.equal(calls.poolQueries.length, 0);
  assert.equal(calls.events.length, 0);
});

// 70. Prevent a volunteer from resolving another volunteer's assignment.
test("prevents a volunteer from failing another volunteer's assignment", async () => {
  const { dbPool, calls } = createResolveAssignmentMock();

  await assert.rejects(
    failDeliveryAssignment(
      8,
      31,
      "Vehicle breakdown during pickup",
      { dbPool }
    ),
    (error) => error.statusCode === 404
  );

  assert.equal(calls.events.length, 0);
});

// 71. Require ADMIN authorization for assignment cancellation.
test("rejects assignment cancellation without administrator authorization", async () => {
  const { dbPool, calls } = createResolveAssignmentMock();

  await assert.rejects(
    cancelDeliveryAssignment(
      8,
      1,
      "Administrative cancellation required",
      { dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.equal(calls.poolQueries.length, 0);
  assert.equal(calls.events.length, 0);
});

// 72. Prevent automatic resolution after food collection.
test("prevents assignment resolution after food has been collected", async () => {
  const { dbPool, calls } = createResolveAssignmentMock({
    listing: {
      listing_id: 7,
      donor_id: 2,
      status: "PICKED_UP",
      is_within_safety_window: 0,
    },

    listingRequests: [
      {
        pickup_request_id: 5,
        listing_id: 7,
        recipient_id: 1,
        requirement_id: 10,
        status: "PICKED_UP",
      },
    ],

    assignments: [
      {
        assignment_id: 8,
        pickup_request_id: 5,
        volunteer_id: 1,
        status: "IN_TRANSIT",
        pickup_started_at: "2026-11-21 10:00:00",
        picked_up_at: "2026-11-21 10:15:00",
        delivered_at: null,
      },
    ],
  });

  await assert.rejects(
    failDeliveryAssignment(
      8,
      30,
      "Delivery could not be completed",
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 73. Cancel an ineligible pickup request and reopen a safe listing.
test("cancels an ineligible pickup request and reopens a safe listing when no active requests remain", async () => {
  const { dbPool, calls, nextPickupStatus, shouldReopenListing } =
    createResolveAssignmentMock({
      requirement: {
        requirement_id: 10,
        recipient_id: 1,
        status: "FULFILLED",
        is_within_need_window: 1,
      },

      activeRequests: [
        { active_count: 0 },
      ],
    });

  const result = await failDeliveryAssignment(
    8,
    30,
    "Recipient requirement is no longer eligible",
    { dbPool }
  );

  assert.deepEqual(result, assignmentDetails);
  assert.equal(nextPickupStatus, "CANCELLED");
  assert.equal(shouldReopenListing, true);

  const requestUpdate = calls.connectionQueries.find(
    (query) => query.sql.includes("UPDATE pickup_requests")
  );

  assert.deepEqual(requestUpdate.params, ["CANCELLED", 5]);

  const listingUpdate = calls.connectionQueries.find(
    (query) => query.sql.includes("UPDATE food_listings")
  );

  assert.ok(listingUpdate);
  assert.match(listingUpdate.sql, /AVAILABLE/i);

  const historyInsert = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("INSERT INTO food_listing_status_history")
  );

  assert.ok(historyInsert);
  assert.equal(
    historyInsert.params[3],
    "DELIVERY_ASSIGNMENT_FAILED"
  );

  assert.ok(calls.events.includes("COMMIT"));
});

// 74. Do not reopen the listing if another pickup request remains active.
test("does not reopen a listing while another pickup request remains active", async () => {
  const { dbPool, calls } = createResolveAssignmentMock({
    requirement: {
      requirement_id: 10,
      recipient_id: 1,
      status: "FULFILLED",
      is_within_need_window: 1,
    },

    activeRequests: [
      { active_count: 1 },
    ],
  });

  await failDeliveryAssignment(
    8,
    30,
    "Requirement is no longer eligible",
    { dbPool }
  );

  const listingUpdate = calls.connectionQueries.find(
    (query) => query.sql.includes("UPDATE food_listings")
  );

  assert.equal(listingUpdate, undefined);

  const historyInsert = calls.connectionQueries.find(
    (query) =>
      query.sql.includes("INSERT INTO food_listing_status_history")
  );

  assert.equal(historyInsert, undefined);

  assert.ok(calls.events.includes("COMMIT"));
});

// 75. Keep volunteer BUSY when another active assignment exists.
test("keeps a volunteer BUSY after failure when another active assignment remains", async () => {
  const { dbPool, calls, newAvailabilityStatus } =
    createResolveAssignmentMock({
      otherActiveAssignments: [
        { assignment_id: 99 },
      ],
    });

  await failDeliveryAssignment(
    8,
    30,
    "Vehicle breakdown during pickup",
    { dbPool }
  );

  assert.equal(newAvailabilityStatus, "BUSY");

  const volunteerUpdate = calls.connectionQueries.find(
    (query) => query.sql.includes("UPDATE volunteers")
  );

  assert.equal(volunteerUpdate, undefined);
  assert.ok(calls.events.includes("COMMIT"));
});

// 76. Roll back when the pickup request cannot be updated.
test("rolls back assignment resolution when pickup request update fails", async () => {
  const { dbPool, calls } = createResolveAssignmentMock({
    requestUpdate: { affectedRows: 0 },
  });

  await assert.rejects(
    failDeliveryAssignment(
      8,
      30,
      "Vehicle breakdown during pickup",
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});

// 77. Roll back when volunteer availability cannot be updated.
test("rolls back assignment resolution when volunteer availability update fails", async () => {
  const { dbPool, calls } = createResolveAssignmentMock({
    volunteerUpdate: new Error(
      "Simulated volunteer availability update failure"
    ),
  });

  await assert.rejects(
    failDeliveryAssignment(
      8,
      30,
      "Vehicle breakdown during pickup",
      { dbPool }
    ),
    /Simulated volunteer availability update failure/
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(!calls.events.includes("COMMIT"));
});
