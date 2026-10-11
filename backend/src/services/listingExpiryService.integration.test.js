
import test, { after } from "node:test";
import assert from "node:assert/strict";

import pool from "../config/db.js";
import { expireStaleListings } from "./listingExpiryService.js";

const enabled = process.env.RUN_DB_INTEGRATION_TESTS === "1";
const options = { skip: !enabled };

async function assertFixtureReferencesExist() {
  const [rows] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM food_donors WHERE donor_id = 1) AS donor_count,
      (SELECT COUNT(*) FROM food_items WHERE food_item_id = 1) AS item_count,
      (SELECT COUNT(*) FROM recipient_organizations
        WHERE recipient_id = 1) AS recipient_count,
      (SELECT COUNT(*) FROM volunteers
        WHERE volunteer_id = 1) AS volunteer_count
  `);

  const fixture = rows[0];

  for (const [field, value] of Object.entries(fixture)) {
    assert.equal(
      Number(value),
      1,
      `Required seeded fixture is missing: ${field}`
    );
  }
}

async function assertNoOtherEligibleExpiryCandidates() {
  const [rows] = await pool.query(`
    SELECT fl.listing_id
    FROM food_listings AS fl
    WHERE fl.status IN ('AVAILABLE', 'MATCHED')
      AND fl.safe_until <= NOW()

      AND NOT EXISTS (
        SELECT 1
        FROM pickup_requests AS pr
        WHERE pr.listing_id = fl.listing_id
          AND pr.status IN ('PICKED_UP', 'DELIVERED')
      )

      AND NOT EXISTS (
        SELECT 1
        FROM pickup_requests AS pr
        JOIN delivery_assignments AS da
          ON da.pickup_request_id = pr.pickup_request_id
        WHERE pr.listing_id = fl.listing_id
          AND (
            da.status IN ('IN_TRANSIT', 'DELIVERED')
            OR da.pickup_started_at IS NOT NULL
            OR da.picked_up_at IS NOT NULL
            OR da.delivered_at IS NOT NULL
          )
      )
    LIMIT 1
  `);

  assert.equal(
    rows.length,
    0,
    "Test stopped: another eligible expired listing exists. Review existing data before running the integration test."
  );
}

async function createExpiredListing(status) {
  const [result] = await pool.execute(
    `INSERT INTO food_listings (
       donor_id,
       food_item_id,
       quantity,
       unit,
       prepared_at,
       available_from,
       safe_until,
       status
     )
     VALUES (
       1,
       1,
       2.00,
       'meals',
       NULL,
       NOW() - INTERVAL 2 HOUR,
       NOW() - INTERVAL 1 HOUR,
       ?
     )`,
    [status]
  );

  return result.insertId;
}

async function cleanupFixture(listingId, pickupRequestId = null) {
  if (pickupRequestId !== null) {
    await pool.execute(
      "DELETE FROM delivery_assignments WHERE pickup_request_id = ?",
      [pickupRequestId]
    );

    await pool.execute(
      "DELETE FROM pickup_requests WHERE pickup_request_id = ?",
      [pickupRequestId]
    );
  }

  if (listingId !== undefined) {
    await pool.execute(
      "DELETE FROM food_listing_status_history WHERE listing_id = ?",
      [listingId]
    );

    await pool.execute(
      "DELETE FROM food_listings WHERE listing_id = ?",
      [listingId]
    );
  }
}

test(
  "MySQL: expires a stale listing and records its audit history",
  options,
  async () => {
    let listingId;

    try {
      await assertFixtureReferencesExist();
      await assertNoOtherEligibleExpiryCandidates();

      listingId = await createExpiredListing("AVAILABLE");

      const result = await expireStaleListings({ dryRun: false });

      assert.ok(
        result.expiredListingIds.includes(listingId),
        `Expected listing ${listingId} to expire`
      );

      const [listings] = await pool.execute(
        "SELECT status FROM food_listings WHERE listing_id = ?",
        [listingId]
      );

      assert.equal(listings[0]?.status, "EXPIRED");

      const [history] = await pool.execute(
        `SELECT previous_status, new_status, reason
         FROM food_listing_status_history
         WHERE listing_id = ?`,
        [listingId]
      );

      assert.equal(history.length, 1);
      assert.equal(history[0].previous_status, "AVAILABLE");
      assert.equal(history[0].new_status, "EXPIRED");
      assert.equal(history[0].reason, "SAFE_UNTIL_PASSED");
    } finally {
      await cleanupFixture(listingId);
    }
  }
);

test(
  "MySQL: preserves a listing with pickup and delivery in progress",
  options,
  async () => {
    let listingId;
    let pickupRequestId;

    try {
      await assertFixtureReferencesExist();
      await assertNoOtherEligibleExpiryCandidates();

      listingId = await createExpiredListing("MATCHED");

      const [requestResult] = await pool.execute(
        `INSERT INTO pickup_requests (
           listing_id, recipient_id, requested_quantity, status
         )
         VALUES (?, 1, 1.00, 'PICKED_UP')`,
        [listingId]
      );

      pickupRequestId = requestResult.insertId;

      await pool.execute(
        `INSERT INTO delivery_assignments (
           pickup_request_id,
           volunteer_id,
           pickup_started_at,
           picked_up_at,
           status
         )
         VALUES (
           ?, 1,
           NOW() - INTERVAL 10 MINUTE,
           NOW() - INTERVAL 5 MINUTE,
           'IN_TRANSIT'
         )`,
        [pickupRequestId]
      );

      const result = await expireStaleListings({ dryRun: false });

      assert.ok(
        result.skippedListings.some(
          (listing) => listing.listingId === listingId
        ),
        `Expected listing ${listingId} to be skipped`
      );

      const [listings] = await pool.execute(
        "SELECT status FROM food_listings WHERE listing_id = ?",
        [listingId]
      );

      const [requests] = await pool.execute(
        "SELECT status FROM pickup_requests WHERE pickup_request_id = ?",
        [pickupRequestId]
      );

      const [assignments] = await pool.execute(
        "SELECT status FROM delivery_assignments WHERE pickup_request_id = ?",
        [pickupRequestId]
      );

      const [history] = await pool.execute(
        "SELECT history_id FROM food_listing_status_history WHERE listing_id = ?",
        [listingId]
      );

      assert.equal(listings[0]?.status, "MATCHED");
      assert.equal(requests[0]?.status, "PICKED_UP");
      assert.equal(assignments[0]?.status, "IN_TRANSIT");
      assert.equal(history.length, 0);
    } finally {
      await cleanupFixture(listingId, pickupRequestId);
    }
  }
);
after(async () => {
  await pool.end();
});