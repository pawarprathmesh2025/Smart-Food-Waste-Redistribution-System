import test from "node:test";
import assert from "node:assert/strict";

import { createListing } from "./listingService.js";

function createMockPool({ failAuditInsert = false } = {}) {
  const calls = {
    events: [],
    auditParams: null,
    listingParams: null,
    commits: 0,
    rollbacks: 0,
  };

  const connection = {
    async beginTransaction() {
      calls.events.push("begin");
    },

    async execute(sql, params = []) {
      const normalizedSql = sql
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (normalizedSql.includes("from food_donors as fd")) {
        calls.events.push("find-donor");

        return [
          [{
            donor_id: 3,
            verification_status: "VERIFIED",
            user_status: "ACTIVE",
          }],
          [],
        ];
      }

      if (normalizedSql.includes("from food_items")) {
        calls.events.push("find-food-item");
        return [[{ food_item_id: 1 }], []];
      }

      if (normalizedSql.startsWith("insert into food_listings")) {
        calls.events.push("listing-insert");
        calls.listingParams = params;

        return [{ insertId: 101, affectedRows: 1 }, []];
      }

      if (
        normalizedSql.startsWith(
          "insert into food_listing_status_history"
        )
      ) {
        calls.events.push("audit-insert");
        calls.auditParams = params;

        if (failAuditInsert) {
          throw new Error("Simulated audit insert failure");
        }

        return [{ affectedRows: 1 }, []];
      }

      throw new Error(`Unexpected connection statement: ${sql}`);
    },

    async commit() {
      calls.commits++;
      calls.events.push("commit");
    },

    async rollback() {
      calls.rollbacks++;
      calls.events.push("rollback");
    },

    release() {
      calls.events.push("release");
    },
  };

  const dbPool = {
    async getConnection() {
      return connection;
    },

    async execute(sql) {
      const normalizedSql = sql
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

      if (normalizedSql.includes("from food_listings as fl")) {
        calls.events.push("fetch-created-listing");

        return [
          [{
            listing_id: 101,
            donor_id: 3,
            status: "AVAILABLE",
          }],
          [],
        ];
      }

      throw new Error(`Unexpected pool statement: ${sql}`);
    },
  };

  return { pool: dbPool, calls };
}

const validListingInput = {
  userId: 22,
  foodItemId: 1,
  quantity: 2,
  unit: "meals",
  preparedAt: null,
  availableFrom: "2026-10-12 21:00:00",
  safeUntil: "2026-10-12 23:00:00",
};

test("creates a listing and records its initial audit history", async () => {
  const mock = createMockPool();

  const result = await createListing(validListingInput, {
    dbPool: mock.pool,
  });

  assert.equal(result.listing_id, 101);
  assert.equal(result.status, "AVAILABLE");

  assert.deepEqual(mock.calls.auditParams, [
    101,
    null,
    "AVAILABLE",
    "LISTING_CREATED",
    22,
  ]);

  assert.equal(mock.calls.commits, 1);
  assert.equal(mock.calls.rollbacks, 0);

  assert.ok(
    mock.calls.events.indexOf("listing-insert") <
      mock.calls.events.indexOf("audit-insert")
  );

  assert.ok(
    mock.calls.events.indexOf("audit-insert") <
      mock.calls.events.indexOf("commit")
  );

  assert.ok(
    mock.calls.events.indexOf("commit") <
      mock.calls.events.indexOf("fetch-created-listing")
  );
});

test("rolls back listing creation when audit insertion fails", async () => {
  const mock = createMockPool({ failAuditInsert: true });

  await assert.rejects(
    createListing(validListingInput, {
      dbPool: mock.pool,
    }),
    /Simulated audit insert failure/
  );

  assert.equal(mock.calls.commits, 0);
  assert.equal(mock.calls.rollbacks, 1);

  assert.ok(mock.calls.events.includes("listing-insert"));
  assert.ok(mock.calls.events.includes("audit-insert"));

  assert.ok(
    mock.calls.events.indexOf("audit-insert") <
      mock.calls.events.indexOf("rollback")
  );

  assert.equal(
    mock.calls.events.includes("fetch-created-listing"),
    false
  );
});