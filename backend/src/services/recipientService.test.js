import test from "node:test";
import assert from "node:assert/strict";

import {
  getAllRecipients,
  getRecipientById,
  createRecipient,
  updateRecipient,
  updateRecipientVerificationStatus,
} from "./recipientService.js";

const recipientDetails = {
  recipient_id: 5,
  user_id: 10,
  organization_name: "Hope Community Kitchen",
  organization_type: "COMMUNITY_KITCHEN",
  capacity: 300,
  verification_status: "PENDING",
};

const validRecipient = {
  userId: 10,
  organizationName: "Hope Community Kitchen",
  organizationType: "COMMUNITY_KITCHEN",
  capacity: 300,
  location: {
    address: "FC Road",
    area: "Shivajinagar",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411005",
    latitude: null,
    longitude: null,
  },
};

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

// 1. Fetch all recipients.
test("fetches all recipient profiles", async () => {
  const dbPool = {
    execute: async (sql) => {
      assert.match(sql, /recipient_organizations/);
      return [[recipientDetails], []];
    },
  };

  const result = await getAllRecipients({ dbPool });

  assert.deepEqual(result, [recipientDetails]);
});

// 2. Fetch recipient by ID.
test("fetches a recipient by ID", async () => {
  const dbPool = {
    execute: async (sql, params) => {
      assert.match(sql, /recipient_id = \?/);
      assert.deepEqual(params, [5]);
      return [[recipientDetails], []];
    },
  };

  const result = await getRecipientById(5, { dbPool });

  assert.deepEqual(result, recipientDetails);
});

// 3. Return null for a missing recipient.
test("returns null when recipient ID does not exist", async () => {
  const dbPool = {
    execute: async () => [[], []],
  };

  const result = await getRecipientById(999, { dbPool });

  assert.equal(result, null);
});

// 4. Successful transactional profile creation.
test("creates recipient location and profile transactionally", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "ACTIVE",
        role_name: "RECIPIENT",
      }], []],
      [[], []],
      [{ insertId: 12 }, []],
      [{ insertId: 5 }, []],
    ],
    detailRows: [recipientDetails],
  });

  const result = await createRecipient(
    validRecipient,
    { dbPool }
  );

  assert.deepEqual(result, recipientDetails);
  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);
  assert.equal(calls.connectionQueries.length, 4);
  assert.match(calls.connectionQueries[2].sql, /INSERT INTO locations/);
  assert.match(calls.connectionQueries[3].sql, /INSERT INTO recipient_organizations/);
  assert.match(calls.connectionQueries[3].sql, /'PENDING'/);
});

// 5. Reject an account with the wrong role.
test("rejects a user without the RECIPIENT role", async () => {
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
    createRecipient(validRecipient, { dbPool }),
    (error) => error.statusCode === 403
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.poolQueries.length, 0);
});

// 6. Prevent duplicate recipient profiles.
test("rejects duplicate recipient profiles", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        user_id: 10,
        status: "ACTIVE",
        role_name: "RECIPIENT",
      }], []],
      [[{ recipient_id: 5 }], []],
    ],
  });

  await assert.rejects(
    createRecipient(validRecipient, { dbPool }),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.connectionQueries.length, 2);
});

// 7. Successfully update recipient organization and location.
test("updates recipient organization and location", async () => {
  const updatedRecipient = {
    ...recipientDetails,
    organization_name: "Hope Community Kitchen Updated",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        recipient_id: 5,
        user_id: 10,
        location_id: 12,
      }], []],
      [{ affectedRows: 1 }, []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [updatedRecipient],
  });

  const result = await updateRecipient(
    5,
    {
      ...validRecipient,
      organizationName: "Hope Community Kitchen Updated",
      isAdmin: false,
    },
    { dbPool }
  );

  assert.deepEqual(result, updatedRecipient);
  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);
  assert.equal(calls.connectionQueries.length, 3);
});

// 8. Prevent unauthorized profile updates.
test("prevents updating another user's recipient profile", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        recipient_id: 5,
        user_id: 10,
        location_id: 12,
      }], []],
    ],
  });

  await assert.rejects(
    updateRecipient(
      5,
      {
        ...validRecipient,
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

// 9. Admin successfully verifies a pending recipient.
test("allows admin to verify a pending recipient", async () => {
  const verifiedRecipient = {
    ...recipientDetails,
    verification_status: "VERIFIED",
  };

  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        recipient_id: 5,
        verification_status: "PENDING",
      }], []],
      [{ affectedRows: 1 }, []],
    ],
    detailRows: [verifiedRecipient],
  });

  const result = await updateRecipientVerificationStatus(
    5,
    "VERIFIED",
    { dbPool }
  );

  assert.deepEqual(result, verifiedRecipient);
  assert.deepEqual(calls.events, [
    "BEGIN",
    "COMMIT",
    "RELEASE",
  ]);
  assert.equal(calls.connectionQueries.length, 2);
});

// 10. Prevent repeated verification.
test("rejects verification of an already reviewed recipient", async () => {
  const { dbPool, calls } = createMockDb({
    connectionResults: [
      [[{
        recipient_id: 5,
        verification_status: "VERIFIED",
      }], []],
    ],
  });

  await assert.rejects(
    updateRecipientVerificationStatus(
      5,
      "REJECTED",
      { dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.ok(calls.events.includes("ROLLBACK"));
  assert.ok(calls.events.includes("RELEASE"));
  assert.equal(calls.poolQueries.length, 0);
});
