
import test from "node:test";
import assert from "node:assert/strict";

import {
  createPickupRequest,
  cancelPickupRequest,
} from "./pickupService.js";

const makeListing = (overrides = {}) => ({
  listing_id: 7,
  donor_id: 1,
  food_item_id: 1,
  quantity: "10.00",
  unit: "meals",
  available_from: "2026-01-01 08:00:00",
  safe_until: "2099-12-31 23:59:59",
  status: "AVAILABLE",
  category_id: 1,
  donor_verification_status: "VERIFIED",
  donor_user_status: "ACTIVE",
  is_available_now: 1,
  is_within_safety_window: 1,
  ...overrides,
});

const makeRequirement = (overrides = {}) => ({
  requirement_id: 10,
  recipient_id: 2,
  category_id: 1,
  food_item_id: 1,
  quantity_required: "10.00",
  unit: "meals",
  needed_by: "2099-12-31 23:59:59",
  status: "OPEN",
  is_within_need_window: 1,
  ...overrides,
});

const makeRecipient = (overrides = {}) => ({
  recipient_id: 2,
  user_id: 7,
  verification_status: "VERIFIED",
  user_status: "ACTIVE",
  ...overrides,
});

const makePickupRequest = (overrides = {}) => ({
  pickup_request_id: 51,
  listing_id: 7,
  recipient_id: 2,
  requirement_id: 10,
  requested_quantity: "2.00",
  requested_at: "2026-11-21 10:00:00",
  scheduled_pickup_at: null,
  status: "PENDING",
  ...overrides,
});

const createMockDbPool = ({
  listing = makeListing(),
  requirement = makeRequirement(),
  recipient = makeRecipient(),
  listingReserved = "0.00",
  requirementAllocated = "0.00",
  insertedPickupRequestId = 51,
  pickupRequest = makePickupRequest(),
  returnedPickupRequest = pickupRequest,
  initialPickupRequest = {
    listing_id: 7,
    requirement_id: 10,
    recipient_id: 2,
  },
  activeRequestCount = 0,
  cancelListingStatus = "MATCHED",
  reopenListingAffectedRows = 1,
  failHistoryInsert = false,
} = {}) => {
  const connectionCalls = [];
  const poolCalls = [];

  const transaction = {
    began: false,
    committed: false,
    rolledBack: false,
    released: false,
  };

  const connection = {
    async beginTransaction() {
      transaction.began = true;
    },

    async commit() {
      transaction.committed = true;
    },

    async rollback() {
      transaction.rolledBack = true;
    },

    release() {
      transaction.released = true;
    },

    async execute(sql, values = []) {
      connectionCalls.push({ sql, values });

      const normalized = sql
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (normalized.includes("from food_listings fl")) {
        return [[listing]];
      }

      if (
        normalized.includes("from recipient_requirements rr")
      ) {
        return [[requirement]];
      }

      if (
        normalized.includes("from recipient_organizations ro")
      ) {
        return [[recipient]];
      }

      if (
        normalized.includes("from food_listings") &&
        normalized.includes("for update")
      ) {
        return [[{
          listing_id: 7,
          status: cancelListingStatus,
        }]];
      }

      if (
        normalized.includes("from recipient_requirements") &&
        normalized.includes("for update")
      ) {
        return [[{ requirement_id: 10 }]];
      }

      if (
        normalized.includes("from recipient_organizations") &&
        normalized.includes("for update")
      ) {
        return [[{
          recipient_id: recipient.recipient_id,
          user_id: recipient.user_id,
        }]];
      }

      if (
        normalized.includes("sum(requested_quantity)") &&
        normalized.includes("where listing_id")
      ) {
        return [[{ reserved_quantity: listingReserved }]];
      }

      if (
        normalized.includes("sum(requested_quantity)") &&
        normalized.includes("where requirement_id")
      ) {
        return [[{
          allocated_quantity: requirementAllocated,
        }]];
      }

      if (normalized.startsWith("insert into pickup_requests")) {
        return [{ insertId: insertedPickupRequestId }];
      }

      if (
        normalized.startsWith("update food_listings") &&
        normalized.includes("set status = 'matched'")
      ) {
        return [{ affectedRows: 1 }];
      }

      if (
        normalized.startsWith("update food_listings") &&
        normalized.includes("set status = 'available'")
      ) {
        return [{ affectedRows: reopenListingAffectedRows }];
      }

      if (
        normalized.startsWith(
          "insert into food_listing_status_history"
        )
      ) {
        if (failHistoryInsert) {
          throw new Error("Simulated history insertion failure.");
        }

        return [{ affectedRows: 1 }];
      }

      if (
        normalized.startsWith("select count(*) as active_count")
      ) {
        return [[{ active_count: activeRequestCount }]];
      }

      if (
        normalized.startsWith("select") &&
        normalized.includes("from pickup_requests") &&
        normalized.includes("for update")
      ) {
        return [[pickupRequest]];
      }

      if (
        normalized.startsWith("update pickup_requests")
      ) {
        return [{ affectedRows: 1 }];
      }

      throw new Error(
        `Unexpected connection query in test: ${normalized}`
      );
    },
  };

  const dbPool = {
    async getConnection() {
      return connection;
    },

    async execute(sql, values = []) {
      poolCalls.push({ sql, values });

      const normalized = sql
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (
  normalized.includes("from pickup_requests pr")
) {
  return [[returnedPickupRequest]];
}

      if (
        normalized.includes("from pickup_requests") &&
        normalized.includes("where pickup_request_id")
      ) {
        return [[initialPickupRequest].filter(Boolean)];
      }

      throw new Error(
        `Unexpected pool query in test: ${normalized}`
      );
    },
  };

  return {
    dbPool,
    connection,
    connectionCalls,
    poolCalls,
    transaction,
  };
};

const validCreatePayload = (overrides = {}) => ({
  userId: 7,
  listingId: 7,
  requirementId: 10,
  requestedQuantity: 2,
  scheduledPickupAt: null,
  ...overrides,
});

test("creates a pickup request and commits its quantity reservation", async () => {
  const mock = createMockDbPool();

  const result = await createPickupRequest(
    validCreatePayload(),
    { dbPool: mock.dbPool }
  );

  assert.equal(result.pickup_request_id, 51);
  assert.equal(result.status, "PENDING");

  assert.equal(mock.transaction.began, true);
  assert.equal(mock.transaction.committed, true);
  assert.equal(mock.transaction.rolledBack, false);
  assert.equal(mock.transaction.released, true);

  const insertCall = mock.connectionCalls.find(
    ({ sql }) =>
      sql.toLowerCase().includes("insert into pickup_requests")
  );

  assert.ok(insertCall);
  assert.deepEqual(insertCall.values, [7, 2, 10, 2, null]);

  const historyCall = mock.connectionCalls.find(
    ({ sql }) =>
      sql.toLowerCase().includes(
        "insert into food_listing_status_history"
      )
  );

  assert.ok(historyCall);
  assert.deepEqual(historyCall.values, [
    7,
    "AVAILABLE",
    "MATCHED",
    "PICKUP_REQUEST_CREATED",
    7,
  ]);
});

test("locks listing, requirement and recipient before inserting the request", async () => {
  const mock = createMockDbPool();

  await createPickupRequest(
    validCreatePayload(),
    { dbPool: mock.dbPool }
  );

  const queries = mock.connectionCalls.map(({ sql }) =>
    sql.replace(/\s+/g, " ").toLowerCase()
  );

  const listingIndex = queries.findIndex(
    (sql) => sql.includes("from food_listings fl")
  );

  const requirementIndex = queries.findIndex(
    (sql) => sql.includes("from recipient_requirements rr")
  );

  const recipientIndex = queries.findIndex(
    (sql) => sql.includes("from recipient_organizations ro")
  );

  const insertIndex = queries.findIndex(
    (sql) => sql.includes("insert into pickup_requests")
  );

  assert.ok(listingIndex >= 0);
  assert.ok(requirementIndex > listingIndex);
  assert.ok(recipientIndex > requirementIndex);
  assert.ok(insertIndex > recipientIndex);
});

test("rejects a quantity exceeding the listing's remaining quantity", async () => {
  const mock = createMockDbPool({
    listing: makeListing({ quantity: "10.00" }),
    listingReserved: "9.00",
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload({ requestedQuantity: 2 }),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.equal(mock.transaction.rolledBack, true);
  assert.equal(mock.transaction.committed, false);

  assert.equal(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes("insert into pickup_requests")
    ),
    false
  );
});

test("rejects a quantity exceeding the requirement's remaining quantity", async () => {
  const mock = createMockDbPool({
    requirement: makeRequirement({
      quantity_required: "10.00",
    }),
    requirementAllocated: "9.00",
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload({ requestedQuantity: 2 }),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 409
  );

  assert.equal(mock.transaction.rolledBack, true);

  assert.equal(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes("insert into pickup_requests")
    ),
    false
  );
});

test("rejects a requirement belonging to another recipient", async () => {
  const mock = createMockDbPool({
    requirement: makeRequirement({
      recipient_id: 999,
    }),
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload(),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.equal(mock.transaction.rolledBack, true);
});

test("rejects an unverified donor listing", async () => {
  const mock = createMockDbPool({
    listing: makeListing({
      donor_verification_status: "PENDING",
    }),
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload(),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 403
  );

  assert.equal(mock.transaction.rolledBack, true);
});

test("rejects incompatible food categories", async () => {
  const mock = createMockDbPool({
    requirement: makeRequirement({
      category_id: 2,
    }),
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload(),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 400
  );

  assert.equal(mock.transaction.rolledBack, true);
});

test("rejects incompatible measurement units", async () => {
  const mock = createMockDbPool({
    requirement: makeRequirement({
      unit: "kg",
    }),
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload(),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 400
  );

  assert.equal(mock.transaction.rolledBack, true);
});

test("rolls back pickup creation when listing history insertion fails", async () => {
  const mock = createMockDbPool({
    failHistoryInsert: true,
  });

  await assert.rejects(
    createPickupRequest(
      validCreatePayload(),
      { dbPool: mock.dbPool }
    ),
    /Simulated history insertion failure/
  );

  assert.equal(mock.transaction.began, true);
  assert.equal(mock.transaction.committed, false);
  assert.equal(mock.transaction.rolledBack, true);
  assert.equal(mock.transaction.released, true);
});

test("rejects invalid pickup input before acquiring a connection", async () => {
  const mock = createMockDbPool();

  await assert.rejects(
    createPickupRequest(
      validCreatePayload({ userId: 0 }),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 401
  );

  await assert.rejects(
    createPickupRequest(
      validCreatePayload({ requestedQuantity: -1 }),
      { dbPool: mock.dbPool }
    ),
    (error) => error.statusCode === 400
  );

  assert.equal(mock.transaction.began, false);
});

test("cancels an owned pending request and releases its reservation", async () => {
  const mock = createMockDbPool({
    cancelListingStatus: "MATCHED",
    activeRequestCount: 0,

    // State before cancellation.
    pickupRequest: makePickupRequest({
      status: "PENDING",
    }),

    // State returned after successful cancellation.
    returnedPickupRequest: makePickupRequest({
      status: "CANCELLED",
    }),
  });

  const result = await cancelPickupRequest(
    51,
    7,
    { dbPool: mock.dbPool }
  );

  assert.equal(result.status, "CANCELLED");

  assert.equal(mock.transaction.began, true);
  assert.equal(mock.transaction.committed, true);
  assert.equal(mock.transaction.rolledBack, false);
  assert.equal(mock.transaction.released, true);

  assert.ok(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes("update pickup_requests")
    )
  );

  assert.ok(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes(
        "insert into food_listing_status_history"
      )
    )
  );

  assert.ok(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes("set status = 'available'")
    )
  );
});

test("does not allow another recipient to cancel the request", async () => {
  const mock = createMockDbPool({
    recipient: makeRecipient({ user_id: 99 }),
  });

  await assert.rejects(
    cancelPickupRequest(51, 7, {
      dbPool: mock.dbPool,
    }),
    (error) => error.statusCode === 404
  );

  assert.equal(mock.transaction.rolledBack, true);
  assert.equal(mock.transaction.committed, false);

  assert.equal(
    mock.connectionCalls.some(({ sql }) =>
      sql.toLowerCase().includes("update pickup_requests")
    ),
    false
  );
});

test("does not allow the recipient to cancel an assigned request", async () => {
  const mock = createMockDbPool({
    pickupRequest: makePickupRequest({
      status: "ASSIGNED",
    }),
  });

  await assert.rejects(
    cancelPickupRequest(51, 7, {
      dbPool: mock.dbPool,
    }),
    (error) => error.statusCode === 409
  );

  assert.equal(mock.transaction.rolledBack, true);
});

test("returns null when the pickup request does not exist", async () => {
  const mock = createMockDbPool({
    initialPickupRequest: null,
  });

  const result = await cancelPickupRequest(
    999,
    7,
    { dbPool: mock.dbPool }
  );

  assert.equal(result, null);
  assert.equal(mock.transaction.began, false);
});
