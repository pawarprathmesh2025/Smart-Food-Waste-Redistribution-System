import test from "node:test";
import assert from "node:assert/strict";

import {
  assessExpirySafety,
  expireStaleListings,
} from "./listingExpiryService.js";

test("allows expiry when no pickup or delivery exists", () => {
  const result = assessExpirySafety();

  assert.equal(result.canExpire, true);
  assert.equal(result.reason, null);
});

test("allows expiry for pending, unstarted workflows", () => {
  const result = assessExpirySafety({
    requests: [
      { status: "PENDING" },
      { status: "ASSIGNED" },
    ],
    assignments: [
      {
        status: "ASSIGNED",
        pickup_started_at: null,
        picked_up_at: null,
        delivered_at: null,
      },
    ],
  });

  assert.equal(result.canExpire, true);
});

test("blocks expiry when a pickup is completed", () => {
  const result = assessExpirySafety({
    requests: [{ status: "PICKED_UP" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when a pickup request is delivered", () => {
  const result = assessExpirySafety({
    requests: [{ status: "DELIVERED" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when delivery is in transit", () => {
  const result = assessExpirySafety({
    assignments: [{ status: "IN_TRANSIT" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when delivery is completed", () => {
  const result = assessExpirySafety({
    assignments: [{ status: "DELIVERED" }],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when pickup has started", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        pickup_started_at: "2026-10-10 10:00:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when food has been picked up", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        picked_up_at: "2026-10-10 10:30:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});

test("blocks expiry when a delivery timestamp exists", () => {
  const result = assessExpirySafety({
    assignments: [
      {
        status: "ASSIGNED",
        delivered_at: "2026-10-10 11:00:00",
      },
    ],
  });

  assert.equal(result.canExpire, false);
});


function createMockDbPool({
  listings,
  requestsByListing = {},
  assignmentsByRequest = {},
  failAuditInsert = false,
}) {
  const calls = {
    beginTransaction: 0,
    commit: 0,
    rollback: 0,
    listingUpdates: [],
    auditInserts: [],
    transactionEvents: [],
  };

  const connection = {
    async beginTransaction() {
      calls.beginTransaction++;
      calls.transactionEvents.push("begin");
    },

    async query(sql) {
      if (sql.includes("FROM food_listings")) {
        return [listings, []];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },

    async execute(sql, params = []) {
      const normalizedSql = sql
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (normalizedSql.startsWith("select pickup_request_id")) {
        return [requestsByListing[params[0]] ?? [], []];
      }

      if (
        normalizedSql.startsWith("select") &&
        normalizedSql.includes("from delivery_assignments")
      ) {
        return [assignmentsByRequest[params[0]] ?? [], []];
      }

      if (normalizedSql.startsWith("update delivery_assignments")) {
        return [{ affectedRows: 1 }, []];
      }

      if (normalizedSql.startsWith("update pickup_requests")) {
        return [{ affectedRows: 1 }, []];
      }

      if (normalizedSql.startsWith("update food_listings")) {
        calls.listingUpdates.push({ sql, params });
        calls.transactionEvents.push("listing-update");
        return [{ affectedRows: 1 }, []];
      }

      if (
        normalizedSql.startsWith(
          "insert into food_listing_status_history"
        )
      ) {
        calls.auditInserts.push({ sql, params });
        calls.transactionEvents.push("audit-insert");

        if (failAuditInsert) {
          throw new Error("Simulated audit insert failure");
        }

        return [{ affectedRows: 1 }, []];
      }

      throw new Error(`Unexpected statement: ${sql}`);
    },

    async commit() {
      calls.commit++;
      calls.transactionEvents.push("commit");
    },

    async rollback() {
      calls.rollback++;
      calls.transactionEvents.push("rollback");
    },

    release() {},
  };

  return {
    calls,
    pool: {
      async getConnection() {
        return connection;
      },
    },
  };
}

test("records audit history when a listing expires", async () => {
  const mock = createMockDbPool({
    listings: [
      {
        listing_id: 42,
        status: "AVAILABLE",
        safe_until: "2026-10-01 10:00:00",
      },
    ],
  });

  const result = await expireStaleListings({
    dryRun: false,
    dbPool: mock.pool,
  });

  assert.deepEqual(result.expiredListingIds, [42]);

  assert.deepEqual(mock.calls.auditInserts[0].params, [
    42,
    "AVAILABLE",
    "EXPIRED",
    "SAFE_UNTIL_PASSED",
    null,
  ]);

  assert.deepEqual(mock.calls.transactionEvents, [
    "begin",
    "listing-update",
    "audit-insert",
    "commit",
  ]);

  assert.equal(mock.calls.rollback, 0);
});

test("does not expire or audit a listing with pickup in progress", async () => {
  const mock = createMockDbPool({
    listings: [
      {
        listing_id: 7,
        status: "MATCHED",
        safe_until: "2026-10-01 10:00:00",
      },
    ],
    requestsByListing: {
      7: [{ pickup_request_id: 55, status: "PICKED_UP" }],
    },
  });

  const result = await expireStaleListings({
    dryRun: false,
    dbPool: mock.pool,
  });

  assert.deepEqual(result.expiredListingIds, []);
  assert.equal(result.skippedListings.length, 1);
  assert.equal(result.skippedListings[0].listingId, 7);
  assert.equal(mock.calls.listingUpdates.length, 0);
  assert.equal(mock.calls.auditInserts.length, 0);
  assert.equal(mock.calls.commit, 1);
});

test("rolls back expiry when audit insertion fails", async () => {
  const mock = createMockDbPool({
    listings: [
      {
        listing_id: 42,
        status: "AVAILABLE",
        safe_until: "2026-10-01 10:00:00",
      },
    ],
    failAuditInsert: true,
  });

  await assert.rejects(
    expireStaleListings({
      dryRun: false,
      dbPool: mock.pool,
    }),
    /Simulated audit insert failure/
  );

  assert.equal(mock.calls.listingUpdates.length, 1);
  assert.equal(mock.calls.auditInserts.length, 1);
  assert.equal(mock.calls.commit, 0);
  assert.equal(mock.calls.rollback, 1);

  assert.deepEqual(mock.calls.transactionEvents, [
    "begin",
    "listing-update",
    "audit-insert",
    "rollback",
  ]);
});

test("rejects invalid listingIds before acquiring a database connection", async () => {
  let connectionRequests = 0;

  const dbPool = {
    async getConnection() {
      connectionRequests++;
      throw new Error("Database connection should not be requested");
    },
  };

  const invalidFilters = [
    null,
    "7",
    [0],
    [-1],
    [1.5],
    [Number.MAX_SAFE_INTEGER + 1],
  ];

  for (const listingIds of invalidFilters) {
    await assert.rejects(
      expireStaleListings({ listingIds, dbPool }),
      {
        name: "TypeError",
        message: "listingIds must be an array of positive safe integers.",
      }
    );
  }

  assert.equal(connectionRequests, 0);
});

test("an empty listingIds array selects no listings", async () => {
  const queries = [];
  let rollbackCount = 0;

  const connection = {
    async beginTransaction() {},

    async query(sql) {
      queries.push(sql);
      return [[], []];
    },

    async execute() {
      assert.fail("No listing should be processed for an empty ID list");
    },

    async rollback() {
      rollbackCount++;
    },

    async commit() {},

    release() {},
  };

  const result = await expireStaleListings({
    listingIds: [],
    dbPool: {
      async getConnection() {
        return connection;
      },
    },
  });

  assert.equal(result.candidatesFound, 0);
  assert.deepEqual(result.expiredListingIds, []);
  assert.match(queries[0], /AND 1 = 0/);
  assert.equal(rollbackCount, 1);
});
